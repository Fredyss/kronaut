import { type Client, postsDuplicate } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import type { QueryClient } from '@tanstack/react-query';
import { Temporal } from 'temporal-polyfill';
import { errorCode, errorStatus } from '../../base/api/errors.ts';
import { type WriteKey, writeKey } from '../../base/api/write-key.ts';
import { apiErrorMessage } from '../../base/locale/i18n.ts';
import { postKey, postsKey } from '../../records/posts/queries.ts';

export interface DuplicateRun {
  readonly client: Client;
  readonly queryClient: QueryClient;
  readonly workspaceId: string;
  readonly postId: string;
  open(postId: string): Promise<void>;
}

const RETRY_WINDOW_MS = 10 * 60 * 1000;

// A lost answer's key serves the retry; past the window a click is a new copy on purpose.
const keys = new Map<string, { readonly key: WriteKey; readonly since: number }>();

function keyOf(workspaceId: string, postId: string): WriteKey {
  const id = `${workspaceId}:${postId}`;
  const now = Temporal.Now.instant().epochMilliseconds;
  const known = keys.get(id);
  if (known !== undefined && now - known.since < RETRY_WINDOW_MS) return known.key;
  const key = writeKey();
  keys.set(id, { key, since: now });
  return key;
}

const running = new Map<string, Promise<void>>();

// A click while the copy is in flight joins it; a second request under the same key would be refused.
export function duplicatePost(run: DuplicateRun): Promise<void> {
  const id = `${run.workspaceId}:${run.postId}`;
  const pending = running.get(id) ?? copy(run).finally(() => running.delete(id));
  running.set(id, pending);
  return pending;
}

async function copy(run: DuplicateRun): Promise<void> {
  const { client, queryClient, workspaceId, postId } = run;
  const key = keyOf(workspaceId, postId);
  try {
    const headers = key.headers(postId);
    const { data } = await postsDuplicate({ client, path: { workspaceId, postId }, headers });
    keys.delete(`${workspaceId}:${postId}`);
    queryClient.setQueryData(postKey(workspaceId, data.id), data);
    await queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) });
    await run.open(data.id);
  } catch (error) {
    key.failed(error);
    if (errorStatus(error) !== 401) toast(apiErrorMessage(errorCode(error)), 'destructive');
  }
}
