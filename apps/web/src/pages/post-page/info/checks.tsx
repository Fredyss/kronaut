import { type Client, type PostsPreflightResponse, postsPreflight } from '@kronaut/sdk';
import { queryOptions, useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { Icon } from '../../../base/ui/icon.tsx';
import { destinationIndex, issueMessage } from '../../../composer/compose/issues.ts';
import { m } from '../../../i18n/post.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { useGoodAgain } from '../../../records/media/use-good-again.ts';
import { type Post, postKey } from '../../../records/posts/queries.ts';
import type { Assets } from '../stage/versions.ts';

function preflightQuery(client: Client, workspaceId: string, { id, version }: Post) {
  return queryOptions({
    queryKey: [...postKey(workspaceId, id), 'preflight', version],
    queryFn: async () => (await postsPreflight({ client, path: { workspaceId, postId: id } })).data,
  });
}

type Channels = ReadonlyMap<string, Channel>;

// The path counts every destination in the check's own order; its list keeps that order only when it holds them all.
function issueLines(
  { issues, destinations }: PostsPreflightResponse,
  channels: Channels,
  total: number,
): string[] {
  const lines = issues.map(({ path, code }) => {
    const index = destinations.length === total ? destinationIndex(path) : null;
    const accountId = index === null ? undefined : destinations[index]?.accountId;
    const channel = channels.get(accountId ?? '')?.displayName;
    const issue = issueMessage(code);
    return channel === undefined ? issue : m.checks_issue({ channel, issue });
  });
  return [...new Set(lines)];
}

function Row({ fine, children }: { readonly fine: boolean; readonly children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 border-t py-2.5 text-sm first:border-t-0 first:pt-0">
      {fine ? (
        <Icon className="mt-0.5 size-4 text-approved">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </Icon>
      ) : (
        <Icon className="mt-0.5 size-4 text-waiting">
          <path d="M12 4 2.5 20h19zM12 10v4.5M12 17.5v.01" />
        </Icon>
      )}
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

interface ChecksProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly channels: Channels;
  readonly assets: Assets;
}

export function Checks({ workspaceId, post, channels, assets }: ChecksProps) {
  const client = useApiClient();
  const { data, isError } = useQuery(preflightQuery(client, workspaceId, post));
  useGoodAgain(workspaceId, {
    damaged: [...assets.values()].some(({ original }) => original === 'damaged'),
    worked: data?.issues.every(({ code }) => code !== 'media_damaged') === true,
  });
  const live = post.destinations.filter(({ state }) => state !== 'canceled');
  const used = live.flatMap((d) => channels.get(d.accountId) ?? []);
  const offline = used.filter((channel) => channel.status !== 'active');
  const known = used.length > 0 && used.length === live.length;
  if (data === undefined && !isError) return null;
  const total = post.destinations.length;
  const lines = data === undefined ? [m.checks_failed()] : issueLines(data, channels, total);
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-[13px] text-muted-foreground">{m.checks_title()}</h2>
      <ul className="flex flex-col">
        {lines.length === 0 ? <Row fine>{m.checks_passed()}</Row> : null}
        {lines.map((line) => (
          <Row key={line} fine={false}>
            {line}
          </Row>
        ))}
        {known && offline.length === 0 ? <Row fine>{m.checks_connected()}</Row> : null}
        {offline.map((channel) => (
          <Row key={channel.id} fine={false}>
            {m.checks_disconnected({ channel: channel.displayName })}
          </Row>
        ))}
      </ul>
    </section>
  );
}
