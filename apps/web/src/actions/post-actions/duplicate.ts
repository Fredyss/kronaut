import { type Client, postsDuplicate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import type { QueryClient } from '@tanstack/react-query';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { type WriteKey, writeKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { postKey, postsKey } from '../../records/posts/queries.ts';

export interface DuplicateRun {
  readonly client: Client;
  readonly queryClient: QueryClient;
  readonly workspaceId: string;
  readonly postId: string;
  open(postId: string): Promise<void>;
}

const keys = new Map<string, WriteKey>();

function keyOf(workspaceId: string, postId: string): WriteKey {
  const id = `${workspaceId}:${postId}`;
  const known = keys.get(id) ?? writeKey('copy');
  keys.set(id, known);
  return known;
}

interface Running {
  open: DuplicateRun['open'];
  readonly done: Promise<void>;
}

const running = new Map<string, Running>();

// A click while the copy is in flight joins it; a second request under the same key would be refused.
// The copy then opens the way the last click asked, which can name another time.
export function duplicatePost(run: DuplicateRun): Promise<void> {
  const id = `${run.workspaceId}:${run.postId}`;
  const pending = running.get(id);
  if (pending !== undefined) {
    pending.open = run.open;
    return pending.done;
  }
  const open = (postId: string) => (running.get(id)?.open ?? run.open)(postId);
  const done = copy({ ...run, open }).finally(() => running.delete(id));
  running.set(id, { open: run.open, done });
  return done;
}

async function copy(run: DuplicateRun): Promise<void> {
  const { client, queryClient, workspaceId, postId } = run;
  const key = keyOf(workspaceId, postId);
  try {
    const path = { workspaceId, postId };
    const { data } = await key.send({ path }, (keyed) => postsDuplicate({ client, ...keyed }));
    keys.delete(`${workspaceId}:${postId}`);
    queryClient.setQueryData(postKey(workspaceId, data.id), data);
    await queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) });
    await run.open(data.id);
  } catch (error) {
    key.failed(error);
    if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
    await queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) });
  }
}
