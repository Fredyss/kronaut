import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { useNumberFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';
import { httpsUrl } from '../../records/posts/destinations.ts';
import {
  type DestinationLinks,
  type LinkClicks,
  postLinkClicksQuery,
  postShortLinksQuery,
  type ShortLink,
} from './queries.ts';

function LinkState({ link }: { readonly link: ShortLink }) {
  if (link.state === 'pending') {
    return <span className="text-muted-foreground">{postText.post_short_link_pending()}</span>;
  }
  if (link.state === 'failed' || link.shortUrl === null) {
    return (
      <span className="text-muted-foreground">
        {postText.post_short_link_failed({ kind: link.error ?? 'unknown' })}
      </span>
    );
  }
  const href = httpsUrl(link.shortUrl);
  return href === null ? (
    <span className="break-all">{link.shortUrl}</span>
  ) : (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-foreground underline underline-offset-4"
    >
      {link.shortUrl}
    </a>
  );
}

type Format = (iso: string) => string;

function Clicks({ row, format }: { readonly row: LinkClicks; readonly format: Format }) {
  const number = useNumberFormat();
  if (row.clicks === null || row.readAt === null) {
    return <span className="text-muted-foreground">{postText.short_link_clicks_unread()}</span>;
  }
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className="tabular-nums">
        {postText.short_link_clicks({ count: row.clicks, value: number(row.clicks) })}
      </span>
      <span className="text-muted-foreground text-xs">
        {m.analytics_as_of({ when: format(row.readAt) })}
      </span>
    </span>
  );
}

interface LinkListProps {
  readonly destination: DestinationLinks | undefined;
  readonly clicks?: readonly LinkClicks[] | undefined;
  readonly format: Format;
}

export function LinkList({ destination, clicks = [], format }: LinkListProps) {
  if (destination?.shorten !== true || destination.links.length === 0) return null;
  const rows = new Map(
    clicks
      .filter((row) => row.destinationId === destination.destinationId)
      .map((row) => [row.longUrl, row]),
  );
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p className="font-medium">{postText.post_short_links_title()}</p>
      <ul className="flex flex-col gap-2">
        {destination.links.map((link) => {
          const row = rows.get(link.longUrl);
          return (
            <li key={link.longUrl} className="flex flex-col gap-0.5">
              <span className="break-all text-muted-foreground">{link.longUrl}</span>
              <LinkState link={link} />
              {row === undefined ? null : <Clicks row={row} format={format} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export interface ShortLinksProps {
  readonly workspaceId: string;
  readonly postId: string;
  readonly destinationId: string;
  readonly counted: boolean;
  readonly format: Format;
}

export function ShortLinks(props: ShortLinksProps) {
  const { workspaceId, postId, destinationId, counted, format } = props;
  const client = useApiClient();
  const links = useQuery(postShortLinksQuery(client, workspaceId, postId)).data;
  const destination = links?.find((d) => d.destinationId === destinationId);
  const ready = destination?.links.some((link) => link.state === 'ready') === true;
  const clicks = useQuery({
    ...postLinkClicksQuery(client, workspaceId, postId),
    enabled: counted && ready,
  }).data;
  return <LinkList destination={destination} clicks={clicks} format={format} />;
}
