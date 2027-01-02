import { type Client, postsCreate, postsUpdate } from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';
import { errorCode, errorStatus, isAmbiguous } from '../../../base/api/errors.ts';
import { idempotency } from '../../../base/api/idempotency.ts';
import { freshPatience, hadNoTurn } from '../../../base/api/when-free.ts';
import { holdWhile, untilStays } from '../../../base/ui/use-stay.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { hasPassed } from '../when/passed.ts';
import type { ComposeInput, ComposeWhen } from './compose-input.ts';
import { type DraftBody, draftBody } from './draft-body.ts';
import { finish } from './finish.ts';
import {
  holds,
  keptPost,
  keyedWrite,
  MAKES_DRAFT,
  type OpenedPost,
  openSession,
  type PendingCreate,
  refresh,
  type SaveSession,
  sendDraft,
  type Write,
} from './save-session.ts';
import { canChange, settlePending } from './settle.ts';
import {
  EarlierTryError,
  PastTimeError,
  SubmitError,
  type SubmitTarget,
  savedTargets,
} from './submit-error.ts';
import { uploadMedia } from './submit-media.ts';
import { adoptVoided, isScheduled, moveScheduled, saveTags, unschedule } from './submit-opened.ts';

function isPast(when: ComposeWhen): boolean {
  if (when.mode !== 'instant') return false;
  return hasPassed(Temporal.PlainDateTime.from(when.scheduleLocal), when.scheduleTz);
}

export type Submit = (input: ComposeInput) => Promise<Post>;

interface NextDraft<Body = DraftBody> {
  readonly when: ComposeWhen;
  readonly body: Body;
  readonly fingerprint: string;
}

function theirDraft({ draft }: SaveSession, { when, fingerprint }: NextDraft): Post | null {
  if (when.mode !== 'draft' || !holds(draft, fingerprint)) return null;
  return draft?.theirs ?? null;
}

async function ensureDraft(
  s: SaveSession,
  next: NextDraft,
  accounts: readonly SubmitTarget[],
): Promise<Post> {
  const { body, fingerprint, when } = next;
  const theirs = theirDraft(s, next);
  if (theirs !== null) return theirs;
  if (s.draft !== null && isScheduled(s.draft.post)) {
    if (isPast(when)) throw new SubmitError('unschedule', new PastTimeError(), accounts);
    s.draft.post = await unschedule(s, s.draft.post, accounts);
  }
  if (s.draft !== null) {
    const { post, overdue } = s.draft;
    if (!holds(s.draft, fingerprint)) return await updateDraft(s, post, next, accounts);
    return overdue === true ? await outrun(s, post, next, accounts) : post;
  }
  if (s.create !== null && s.create.fingerprint !== fingerprint && s.create.ambiguous) {
    const earlier = await createDraft(s, s.create, accounts, true);
    if (earlier !== null) return await updateDraft(s, earlier, next, accounts);
  }
  if (s.create?.fingerprint !== fingerprint) {
    s.create = { fingerprint, key: crypto.randomUUID(), body, ambiguous: false };
  }
  return (await createDraft(s, s.create, accounts, false)) as Post;
}

// These come before the server looks the key up, so they say nothing about an earlier try that got no answer.
const UNJUDGED: ReadonlySet<number | null> = new Set([401, 403, 409, 429]);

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
    if (isAmbiguous(error)) entry.ambiguous = !hadNoTurn(error) || entry.ambiguous;
    else if (!UNJUDGED.has(errorStatus(error))) entry.ambiguous = false;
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

async function patchDraft(
  s: SaveSession,
  current: Post,
  next: NextDraft<Partial<DraftBody>>,
): Promise<Post> {
  let post = current;
  const isEmpty = Object.keys(next.body).length === 0;
  for (let attempt = 0; ; attempt++) {
    const patch = { expectedVersion: post.version, ...next.body };
    const path = { workspaceId: s.workspaceId, postId: post.id };
    const fingerprint = JSON.stringify({ postId: post.id, patch });
    const write: Write = { slot: 'update', fingerprint, ...(isEmpty && { makes: MAKES_DRAFT }) };
    try {
      const data = await keyedWrite(s, write, async (keyed) => {
        const headers = idempotency(keyed);
        const send = () => postsUpdate({ client: s.client, path, body: patch, headers });
        return (await sendDraft(s, next.body, send)).data;
      });
      s.draft = { fingerprint: next.fingerprint, post: data };
      return data;
    } catch (error) {
      if (!isStaleVersion(error) || attempt > 0 || s.opened) throw error;
      post = await refresh(s, post);
      if (!canChange(s, post, true)) {
        s.stale = true;
        throw new EarlierTryError(post.id);
      }
    }
  }
}

// Nothing changed, but a request that still runs has to meet a newer version. An edit that names the channels would drop
// the canceled ones, so this one names nothing.
async function outrun(
  s: SaveSession,
  current: Post,
  next: NextDraft,
  accounts: readonly SubmitTarget[],
): Promise<Post> {
  try {
    return await patchDraft(s, current, { ...next, body: {} });
  } catch (error) {
    throw new SubmitError('update', error, accounts);
  }
}

async function updateDraft(
  s: SaveSession,
  current: Post,
  next: NextDraft,
  accounts: readonly SubmitTarget[],
): Promise<Post> {
  try {
    return await patchDraft(s, current, next);
  } catch (error) {
    if (isAmbiguous(error) && s.draft !== null) s.draft.doubt = 'edit';
    throw new SubmitError('update', error, accounts);
  }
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
  await settlePending(s, input, next.fingerprint, accounts);
  if (s.draft !== null && (s.opened || isScheduled(s.draft.post))) {
    await saveTags(s, s.draft.post, input, accounts);
  }
  const moved = await moveScheduled(s, input, next.fingerprint);
  if (moved !== null) return moved;
  const post = await saveTags(s, await ensureDraft(s, next, accounts), input, accounts);
  if (when.mode === 'draft') return post;
  try {
    const data = await finish(s, post, { ...input, when });
    s.draft = null;
    return data;
  } catch (error) {
    throw new SubmitError(
      input.request === null ? 'schedule' : 'request',
      error,
      savedTargets(post),
    );
  }
}

const OUTDATED: ReadonlySet<string> = new Set([
  'version_conflict',
  'not_editable',
  'conflict',
  'destination_live',
]);

// Only an edit that got no answer leaves no doubt that the post is a draft. Once its state refused a write, someone
// changed it since, so all that is sure is that it was unscheduled.
function leftAs({ unscheduled, lost, stale }: SaveSession, { cause }: SubmitError) {
  if (!unscheduled || cause instanceof EarlierTryError) return null;
  if (lost.some(({ slot }) => slot !== 'update')) return null;
  return stale ? 'off_schedule' : 'draft';
}

// A new post whose state refused the change is read first by the next save. An opened one has to be loaded again.
function describe(s: SaveSession, error: SubmitError): void {
  const refused = s.draft !== null && OUTDATED.has(errorCode(error.cause));
  if (refused) s.stale = true;
  error.unscheduled = s.unscheduled;
  const left = leftAs(s, error);
  error.nowDraft = left === 'draft';
  error.offSchedule = left === 'off_schedule';
  error.outdated = refused && !s.opened;
  error.kept = keptPost(s);
}

export function createSubmitter(client: Client, workspaceId: string, opened?: OpenedPost): Submit {
  const s = openSession(client, workspaceId, opened);
  return async function submit(input) {
    s.patience = freshPatience();
    try {
      return await publish(s, input);
    } catch (error) {
      if (await adoptVoided(s, error)) return await submit(input);
      if (error instanceof SubmitError) describe(s, error);
      throw error;
    }
  };
}
