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

// `post` stays as it was opened when someone else has changed it, so that no write goes over their edit, and `theirs` is
// what it is now. `overdue` means that a request without an answer may still run, until the post has a newer version.
export interface SavedDraft {
  readonly fingerprint: string;
  post: Post;
  theirs?: Post;
  readonly overdue?: boolean;
}

type Slot = 'update' | 'tags' | 'unschedule' | 'schedule';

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
  lost: { readonly slot: Slot; readonly fingerprint: string } | null;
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
    lost: null,
    reached: false,
  };
}

// An edit doesn't take the place of a schedule that may still go through. Tags have no version, so they are sent again.
function markLost(s: SaveSession, slot: Slot, fingerprint: string): void {
  s.reached = true;
  if (slot === 'tags') s.savedTags = null;
  else if (slot !== 'update' || s.lost === null) s.lost = { slot, fingerprint };
}

// A failed write keeps its key, so the next save of the same request replays it. One that got no answer may still be
// running until the post has a newer version than it asked for.
export async function keyedWrite<T>(
  s: SaveSession,
  slot: Slot,
  fingerprint: string,
  call: (keyed: Keyed) => Promise<T>,
): Promise<T> {
  const keyed = keyFor(s.keys[slot], fingerprint);
  s.keys[slot] = keyed;
  try {
    const result = await call(keyed);
    s.keys[slot] = null;
    if (slot !== 'tags') {
      s.lost = null;
      s.stale = false;
    }
    s.reached = true;
    return result;
  } catch (error) {
    if (isAmbiguous(error)) markLost(s, slot, fingerprint);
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
