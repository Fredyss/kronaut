import {
  type Client,
  postsCreate,
  postsRequestApproval,
  postsSchedule,
  postsUpdate,
} from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';
import { errorCode, isAmbiguous } from '../../../base/api/errors.ts';
import { idempotency } from '../../../base/api/idempotency.ts';
import { freshPatience, hadNoTurn } from '../../../base/api/when-free.ts';
import { holdWhile, untilStays } from '../../../base/ui/use-stay.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { hasPassed } from '../when/passed.ts';
import { approvalBody } from './approval-body.ts';
import type { ComposeInput, ComposeWhen, ScheduleWhen } from './compose-input.ts';
import { consentBody } from './consent-body.ts';
import { type DraftBody, draftBody } from './draft-body.ts';
import {
  keyedWrite,
  type OpenedPost,
  openSession,
  type PendingCreate,
  refresh,
  type SaveSession,
  sendDraft,
} from './save-session.ts';
import { PastTimeError, SubmitError, type SubmitTarget } from './submit-error.ts';
import { uploadMedia } from './submit-media.ts';
import {
  adoptVoided,
  isScheduled,
  moveOpened,
  saveTags,
  settlePending,
  unschedule,
} from './submit-opened.ts';

function isPast(when: ComposeWhen): boolean {
  if (when.mode !== 'instant') return false;
  return hasPassed(Temporal.PlainDateTime.from(when.scheduleLocal), when.scheduleTz);
}

export type Submit = (input: ComposeInput) => Promise<Post>;

interface NextDraft {
  readonly when: ComposeWhen;
  readonly body: DraftBody;
  readonly fingerprint: string;
}

async function ensureDraft(
  s: SaveSession,
  next: NextDraft,
  accounts: readonly SubmitTarget[],
): Promise<Post> {
  const { body, fingerprint, when } = next;
  if (s.opened && s.draft !== null && isScheduled(s.draft.post)) {
    if (isPast(when)) throw new SubmitError('unschedule', new PastTimeError(), accounts);
    s.draft.post = await unschedule(s, s.draft.post, accounts);
  }
  if (s.draft?.fingerprint === fingerprint) return s.draft.post;
  if (s.draft !== null) return await updateDraft(s, s.draft.post, next, accounts);
  if (s.create !== null && s.create.fingerprint !== fingerprint && s.create.ambiguous) {
    const earlier = await createDraft(s, s.create, accounts, true);
    if (earlier !== null) return await updateDraft(s, earlier, next, accounts);
  }
  if (s.create?.fingerprint !== fingerprint) {
    s.create = { fingerprint, key: crypto.randomUUID(), body, ambiguous: false };
  }
  return (await createDraft(s, s.create, accounts, false)) as Post;
}

async function createDraft(
  s: SaveSession,
  entry: PendingCreate,
  accounts: readonly SubmitTarget[],
  replay: boolean,
): Promise<Post | null> {
  try {
    const { body } = entry;
    const path = { workspaceId: s.workspaceId };
    const headers = idempotency(entry);
    const { data } = await sendDraft(s, body, () =>
      postsCreate({ client: s.client, path, body, headers }),
    );
    s.draft = { fingerprint: entry.fingerprint, post: data };
    s.create = null;
    return data;
  } catch (error) {
    // Having no turn says nothing about an earlier try that got no answer.
    if (!hadNoTurn(error)) entry.ambiguous = isAmbiguous(error);
    if (replay && !entry.ambiguous) {
      s.create = null;
      return null;
    }
    throw new SubmitError('create', error, accounts);
  }
}

// Only a stale expectedVersion is cured by reading the post again; any other refusal would refuse again.
function isStaleVersion(error: unknown): boolean {
  return errorCode(error) === 'version_conflict';
}

async function patchDraft(s: SaveSession, current: Post, next: NextDraft): Promise<Post> {
  let post = current;
  for (let attempt = 0; ; attempt++) {
    const patch = { expectedVersion: post.version, ...next.body };
    const path = { workspaceId: s.workspaceId, postId: post.id };
    try {
      const data = await keyedWrite(
        s,
        'update',
        JSON.stringify({ postId: post.id, patch }),
        async (keyed) => {
          const headers = idempotency(keyed);
          const send = () => postsUpdate({ client: s.client, path, body: patch, headers });
          return (await sendDraft(s, next.body, send)).data;
        },
      );
      s.draft = { fingerprint: next.fingerprint, post: data };
      return data;
    } catch (error) {
      if (!isStaleVersion(error) || attempt > 0 || s.opened) throw error;
      post = await refresh(s, post);
    }
  }
}

async function updateDraft(
  s: SaveSession,
  current: Post,
  next: NextDraft,
  accounts: readonly SubmitTarget[],
): Promise<Post> {
  try {
    return await patchDraft(s, s.stale ? await refresh(s, current) : current, next);
  } catch (error) {
    if (isStaleVersion(error) && !s.opened) s.stale = true;
    throw new SubmitError('update', error, accounts);
  }
}

function finish(
  s: SaveSession,
  post: Post,
  when: ScheduleWhen,
  { request, consent, acknowledgeDuplicate }: ComposeInput,
): Promise<Post> {
  const path = { workspaceId: s.workspaceId, postId: post.id };
  if (request !== null) {
    const body = approvalBody(post.version, when, request.note);
    return keyedWrite(
      s,
      'schedule',
      JSON.stringify({ postId: post.id, request: body }),
      async (keyed) => {
        const headers = idempotency(keyed);
        return (await postsRequestApproval({ client: s.client, path, body, headers })).data;
      },
    );
  }
  const body = {
    expectedVersion: post.version,
    ...when,
    ...consentBody(post, consent, 'draft'),
    ...(acknowledgeDuplicate === true ? { acknowledgeDuplicate } : {}),
  };
  return keyedWrite(s, 'schedule', JSON.stringify({ postId: post.id, body }), async (keyed) => {
    const headers = idempotency(keyed);
    return (await postsSchedule({ client: s.client, path, body, headers })).data;
  });
}

async function publish(s: SaveSession, input: ComposeInput): Promise<Post> {
  const accounts = input.destinations.map(({ accountId, variant }) => ({ accountId, variant }));
  const body = draftBody(input, await uploadMedia(s, input, accounts));
  // Again after the upload, which can take longer than a hold lasts, so the person can be signing out by now.
  await untilStays();
  return await holdWhile('post', () => write(s, input, accounts, body));
}

async function write(
  s: SaveSession,
  input: ComposeInput,
  accounts: readonly SubmitTarget[],
  body: DraftBody,
): Promise<Post> {
  const { when } = input;
  const next = { when, body, fingerprint: JSON.stringify(body) };
  await settlePending(s, when, accounts);
  if (s.opened && s.draft !== null) await saveTags(s, s.draft.post, input, accounts);
  const moved = await moveOpened(s, input, next.fingerprint, accounts);
  if (moved !== null) return moved;
  let post = await saveTags(s, await ensureDraft(s, next, accounts), input, accounts);
  if (when.mode === 'draft') return post;
  const posted = post.destinations.map(({ accountId, variant }) => ({ accountId, variant }));
  try {
    if (s.stale) post = await refresh(s, post);
    if (s.draft !== null) s.draft.post = post;
    if (!s.opened && post.publishSummary !== 'draft') return post;
    const data = await finish(s, post, when, input);
    s.draft = null;
    return data;
  } catch (error) {
    if (isStaleVersion(error) && !s.opened) s.stale = true;
    throw new SubmitError(input.request === null ? 'schedule' : 'request', error, posted);
  }
}

export function createSubmitter(client: Client, workspaceId: string, opened?: OpenedPost): Submit {
  const s = openSession(client, workspaceId, opened);
  return async function submit(input) {
    s.patience = freshPatience();
    try {
      return await publish(s, input);
    } catch (error) {
      if (await adoptVoided(s, error)) return await submit(input);
      if (error instanceof SubmitError) error.unscheduled = s.unscheduled;
      throw error;
    }
  };
}
