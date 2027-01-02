import { type Client, type PostsCreateData, postsGet } from '@kronaut/sdk';
import { isAmbiguous } from '../../../base/api/errors.ts';
import { type Keyed, keyFor } from '../../../base/api/idempotency.ts';
import { freshPatience, type Patience, whenFree } from '../../../base/api/when-free.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { DraftBody } from './draft-body.ts';
import type { KeptPost } from './submit-error.ts';
import type { UploadCache } from './submit-media.ts';

export interface PendingCreate extends Keyed {
  readonly body: PostsCreateData['body'];
  ambiguous: boolean;
}

export interface OpenedPost {
  readonly post: Post;
  readonly fingerprint: string;
}

// `fingerprint` is the content of `post`. `post` stays as it was opened when someone else has changed it, so that no
// write goes over their edit, and `theirs` is what it is now. `overdue` means that a request without an answer may still
// run, until the post has a newer version. `asked` means that the post waits for approval because of this form. `doubt`
// says why the server may hold something else than `post`: an edit that got no answer, or someone else's change.
export interface SavedDraft {
  readonly fingerprint: string;
  post: Post;
  theirs?: Post;
  readonly overdue?: boolean;
  readonly asked?: boolean;
  doubt?: 'edit' | 'change';
}

export function holds(draft: SavedDraft | null, fingerprint: string): boolean {
  return draft?.fingerprint === fingerprint && draft.doubt === undefined;
}

type Slot = 'update' | 'tags' | 'unschedule' | 'schedule';

// What tells from a post that was read that this write went through: its version, counted from the one it was sent for,
// and the state and time it asked for.
interface Outcome {
  readonly versions: number;
  readonly is: (post: Post) => boolean;
}

// A post that is a draft again after an approval has the version that the request for it made.
export const MAKES_DRAFT: Outcome = {
  versions: 1,
  is: ({ publishSummary, approval, version }) =>
    publishSummary === 'draft' && approval?.postVersion !== version,
};

// An edit that changes the content has no outcome here, because the server stores it in another form than it was sent.
export interface Write {
  readonly slot: Slot;
  readonly fingerprint: string;
  readonly makes?: Outcome;
}

export interface SaveSession {
  readonly client: Client;
  readonly workspaceId: string;
  readonly uploads: UploadCache;
  readonly opened: boolean;
  patience: Patience;
  readonly keys: Record<Slot, Keyed | null>;
  create: PendingCreate | null;
  savedTags: readonly string[] | null;
  draft: SavedDraft | null;
  unscheduled: boolean;
  refusedMove: string | null;
  // The copy of the post here is out of date: its state refused a write, or someone else changed it.
  stale: boolean;
  // All were sent for the version of the copy here, so at most one of them goes through.
  lost: readonly Write[];
  reached: boolean;
}

// A post canceled everywhere only returns to draft through a PATCH, and schedule skips it otherwise.
function openedDraft({ post, fingerprint }: OpenedPost) {
  const canceled = post.destinations.every((destination) => destination.state === 'canceled');
  return { fingerprint: canceled ? '' : fingerprint, post };
}

export function openSession(client: Client, workspaceId: string, opened?: OpenedPost): SaveSession {
  return {
    client,
    workspaceId,
    uploads: new Map(),
    opened: opened !== undefined,
    patience: freshPatience(),
    keys: { update: null, tags: null, unschedule: null, schedule: null },
    create: null,
    savedTags: opened?.post.tags.map((tag) => tag.id) ?? [],
    draft: opened === undefined ? null : openedDraft(opened),
    unscheduled: false,
    refusedMove: null,
    stale: false,
    lost: [],
    reached: false,
  };
}

// Tags have no version, so they are sent again.
function markLost(s: SaveSession, write: Write): void {
  s.reached = true;
  if (write.slot === 'tags') s.savedTags = null;
  else s.lost = [...s.lost, write];
}

// A failed write keeps its key, so the next save of the same request replays it. One that got no answer may still be
// running until the post has a newer version than it asked for. Its answer can be the first one, from before someone else
// changed the post.
export async function keyedWrite<T>(
  s: SaveSession,
  write: Write,
  call: (keyed: Keyed) => Promise<T>,
): Promise<T> {
  const { slot, fingerprint } = write;
  const keyed = keyFor(s.keys[slot], fingerprint);
  s.keys[slot] = keyed;
  const isOld = s.lost.some((lost) => lost.slot === slot && lost.fingerprint === fingerprint);
  try {
    const result = await call(keyed);
    s.keys[slot] = null;
    if (slot !== 'tags') {
      s.lost = [];
      s.stale = isOld;
    }
    s.reached = true;
    return result;
  } catch (error) {
    if (isAmbiguous(error)) markLost(s, write);
    throw error;
  }
}

// What closing the form leaves on the server: a new post that was created, or an opened one that a write has changed.
export function keptPost({ create, draft, opened, reached }: SaveSession): KeptPost | null {
  if (draft === null) return create?.ambiguous === true ? { postId: null } : null;
  return opened && !reached ? null : { postId: draft.post.id };
}

function takesMoment({ items = [], variants = [] }: Partial<DraftBody>): boolean {
  const all = [...items, ...variants.flatMap((variant) => variant.items)];
  return all.some(({ media = [] }) => media.some(({ cover }) => cover && 'atMs' in cover));
}

// The server takes few pictures out of videos at once, so such a save may have to wait for its turn.
export async function sendDraft<T>(
  s: SaveSession,
  body: Partial<DraftBody>,
  send: () => Promise<T>,
): Promise<T> {
  return takesMoment(body) ? await whenFree(s.patience, send) : await send();
}

export async function refresh(s: SaveSession, post: Post): Promise<Post> {
  const { data } = await postsGet({
    client: s.client,
    path: { workspaceId: s.workspaceId, postId: post.id },
  });
  if (data.publishSummary !== 'draft') s.unscheduled = false;
  return data;
}
