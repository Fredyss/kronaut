import { type Client, type PostsCreateData, postsGet } from '@kronaut/sdk';
import { type Keyed, keyFor } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { UploadCache } from './submit-media.ts';

export interface PendingCreate extends Keyed {
  readonly body: PostsCreateData['body'];
  ambiguous: boolean;
}

export interface OpenedPost {
  readonly post: Post;
  readonly fingerprint: string;
}

type Slot = 'update' | 'tags' | 'unschedule' | 'schedule';

export interface SaveSession {
  readonly client: Client;
  readonly workspaceId: string;
  readonly uploads: UploadCache;
  readonly opened: boolean;
  readonly keys: Record<Slot, Keyed | null>;
  create: PendingCreate | null;
  savedTags: readonly string[];
  draft: { readonly fingerprint: string; post: Post } | null;
  unscheduled: boolean;
  refusedMove: string | null;
  stale: boolean;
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
    keys: { update: null, tags: null, unschedule: null, schedule: null },
    create: null,
    savedTags: opened?.post.tags.map((tag) => tag.id) ?? [],
    draft: opened === undefined ? null : openedDraft(opened),
    unscheduled: false,
    refusedMove: null,
    stale: false,
  };
}

// A failed write keeps its key, so the next save of the same request replays it.
export async function keyedWrite<T>(
  s: SaveSession,
  slot: Slot,
  fingerprint: string,
  call: (keyed: Keyed) => Promise<T>,
): Promise<T> {
  const keyed = keyFor(s.keys[slot], fingerprint);
  s.keys[slot] = keyed;
  const result = await call(keyed);
  s.keys[slot] = null;
  return result;
}

export async function refresh(s: SaveSession, post: Post): Promise<Post> {
  const { data } = await postsGet({
    client: s.client,
    path: { workspaceId: s.workspaceId, postId: post.id },
  });
  s.stale = false;
  return data;
}
