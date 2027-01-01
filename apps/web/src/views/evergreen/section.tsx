import {
  type Client,
  type EvergreenGetResponse,
  evergreenGet,
  evergreenMark,
  evergreenUnmark,
} from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { failureText, type Says } from '../../base/api/write-failure.ts';
import { useWriteKey } from '../../base/api/write-key.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';
import type { Channel } from '../../records/channels/queries.ts';
import { refreshMedia } from '../../records/media/refresh-media.ts';
import { type Post, postKey } from '../../records/posts/queries.ts';

export const EVERGREEN_ROLES: ReadonlySet<string> = new Set(['owner', 'admin', 'editor']);

interface EvergreenScope {
  readonly workspaceId: string;
  readonly postId: string;
}

const REFUSED: Says = {
  details: {
    media_cleared: () => postText.evergreen_media_cleared(),
    media_damaged: () => m.post_media_damaged(),
  },
};

function evergreenQuery(client: Client, path: EvergreenScope) {
  return queryOptions({
    queryKey: ['evergreen', path.workspaceId, path.postId],
    queryFn: async () => (await evergreenGet({ client, path })).data,
  });
}

export function useToggle(path: EvergreenScope) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = useWriteKey('replace');
  return useMutation({
    mutationFn: async (on: boolean): Promise<EvergreenGetResponse> => {
      const call = on ? evergreenMark : evergreenUnmark;
      const operation = on ? 'mark' : 'unmark';
      return (await key.send({ operation, path }, (keyed) => call({ client, ...keyed }))).data;
    },
    onSuccess: async (state) => {
      key.done();
      queryClient.setQueryData(evergreenQuery(client, path).queryKey, state);
      await queryClient.invalidateQueries({ queryKey: postKey(path.workspaceId, path.postId) });
    },
    onError: (error) => {
      key.failed(error);
      if (errorStatus(error) !== 401) toast(failureText(error, REFUSED), 'destructive');
    },
    // It changes when a video is cleared, and a refusal can name a damaged file that the page shows without its note.
    onSettled: () => refreshMedia(queryClient, path.workspaceId),
  });
}

interface SectionProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly channels: ReadonlyMap<string, Channel>;
  readonly format: (iso: string) => string;
  readonly editable: boolean;
}

export function EvergreenSection({ workspaceId, post, channels, format, editable }: SectionProps) {
  const client = useApiClient();
  const scope = { workspaceId, postId: post.id };
  const state = useQuery({ ...evergreenQuery(client, scope), enabled: post.evergreen !== null });
  const toggle = useToggle(scope);
  const switchId = useId();
  if (post.evergreen === null && !editable) return null;
  const data = post.evergreen === null ? undefined : state.data;
  const reason = data?.state === 'removed' ? data.stateReason : null;
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-card p-4 text-sm">
      <div className="flex items-center gap-3">
        <input
          id={switchId}
          type="checkbox"
          role="switch"
          aria-checked={post.evergreen === 'active'}
          checked={post.evergreen === 'active'}
          disabled={!editable || toggle.isPending}
          onChange={(event) => toggle.mutate(event.currentTarget.checked)}
          className="size-4 accent-primary"
        />
        <label htmlFor={switchId} className="font-medium">
          {postText.evergreen_label()}
        </label>
      </div>
      {reason === null || reason === 'unmarked' ? null : (
        <p className="text-muted-foreground">{postText.evergreen_reason({ reason })}</p>
      )}
      {data === undefined || data.recent.length === 0 ? null : (
        <>
          <h2 className="font-medium">{postText.evergreen_copies()}</h2>
          <ul className="flex flex-col gap-1">
            {data.recent.map((copy) => {
              const text = postText.evergreen_copy({
                channel: channels.get(copy.channelId)?.displayName ?? copy.channelId,
                when: format(copy.slotAt),
              });
              return (
                <li key={`${copy.channelId}${copy.slotAt}`}>
                  {copy.copyPostId === null ? (
                    text
                  ) : (
                    <Link
                      to="/posts/$postId"
                      params={{ postId: copy.copyPostId }}
                      className="underline underline-offset-4"
                    >
                      {text}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
