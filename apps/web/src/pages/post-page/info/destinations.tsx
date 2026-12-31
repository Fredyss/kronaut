import type { ReactNode } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { providerUi } from '../../../base/providers/ui.ts';
import { contentProblem } from '../../../composer/compose/content/problem.ts';
import { issueMessage, sentIssueMessage } from '../../../composer/compose/issues.ts';
import { ShortLinks } from '../../../content/short-links/post-links.tsx';
import { m as postText } from '../../../i18n/post.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { destinationLabel, httpsUrl } from '../../../records/posts/destinations.ts';
import { docText, isBlank, toDoc } from '../../../records/posts/doc.ts';
import { CANCEL_ROLES, canDuplicate, editableBy } from '../../../records/posts/permissions.ts';
import { shownSignature } from '../../../records/posts/post-signature.ts';
import type { Destination, Post } from '../../../records/posts/queries.ts';
import { Parts } from '../stage/parts.tsx';
import { type Assets, type Item, ownItems } from '../stage/versions.ts';
import { CancelRest, stopOf } from './cancel-rest.tsx';
import { CopyLink } from './copy-link.tsx';
import { Facts } from './facts.tsx';

function signatureText(
  destination: Destination,
  channel: Channel | undefined,
  main: Item | undefined,
) {
  const signature = shownSignature(destination, channel);
  return signature === null || isBlank(toDoc(main?.doc)) ? null : docText(signature);
}

interface RowProps {
  readonly destination: Destination;
  readonly channel: Channel | undefined;
  readonly main: Item | undefined;
  readonly custom: readonly Item[] | undefined;
  readonly deciding: boolean;
  readonly problem: ReactNode;
  readonly shared: Shared;
  readonly shortLinks: ReactNode;
  readonly cancelRest: ReactNode;
}

interface Shared {
  readonly workspaceId: string;
  readonly assets: Assets;
  readonly loading: boolean;
  readonly stats: boolean;
  readonly canKeep: boolean;
  format(iso: string): string;
}

function Times({ destination, shared }: Pick<RowProps, 'destination' | 'shared'>) {
  const { publishedAt, scheduledAt, nextPartAt } = destination;
  const link = httpsUrl(destination.remoteUrl);
  if (publishedAt === null && scheduledAt === null && link === null) return null;
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-sm">
      {publishedAt === null ? null : (
        <span>{postText.post_published_at({ when: shared.format(publishedAt) })}</span>
      )}
      {publishedAt !== null || scheduledAt === null ? null : (
        <span>{m.post_scheduled_at({ when: shared.format(scheduledAt) })}</span>
      )}
      {nextPartAt == null ? null : (
        <span>{postText.rest_next({ when: shared.format(nextPartAt) })}</span>
      )}
      {link === null ? null : (
        <>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-4"
          >
            {m.post_view()}
          </a>
          <CopyLink url={link} />
        </>
      )}
    </div>
  );
}

function OwnVersion({
  items,
  deciding,
  shared,
}: {
  readonly items: readonly Item[];
  readonly deciding: boolean;
  readonly shared: Shared;
}) {
  return (
    <details className="text-sm" open={deciding}>
      <summary className="cursor-pointer text-muted-foreground">
        {postText.post_customized()}
      </summary>
      <div className="mt-2 flex flex-col gap-3 rounded-lg bg-secondary p-3 [&_img]:max-h-40 [&_video]:max-h-40">
        <Parts
          workspaceId={shared.workspaceId}
          items={items}
          assets={shared.assets}
          loading={shared.loading}
          canKeep={shared.canKeep}
        />
      </div>
    </details>
  );
}

function DestinationRow(props: RowProps) {
  const { destination, channel, main, custom, deciding, shared } = props;
  const signature = signatureText(destination, channel, custom?.[0] ?? main);
  const network = providerUi(destination.provider).name();
  return (
    <li className="flex flex-col gap-2 border-t py-3 first:border-t-0 first:pt-0">
      <div className="flex min-w-0 items-center gap-2.5">
        <ProviderIcon provider={destination.provider} className="size-4" />
        <span className="truncate font-medium text-sm">{channel?.displayName ?? network}</span>
        {channel === undefined ? null : <span className="sr-only">{network}</span>}
        {deciding && destination.state === 'draft' ? null : (
          <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">
            {destinationLabel(destination)}
          </span>
        )}
      </div>
      <Times destination={destination} shared={shared} />
      {props.cancelRest}
      {props.problem}
      <Facts destination={destination} channel={channel} />
      {signature === null ? null : (
        <p className="whitespace-pre-wrap break-words text-muted-foreground text-sm">
          {postText.post_signature({ text: signature })}
        </p>
      )}
      {props.shortLinks}
      {custom === undefined ? null : (
        <OwnVersion items={custom} deciding={deciding} shared={shared} />
      )}
    </li>
  );
}

interface ProblemProps {
  readonly post: Post;
  readonly destination: Destination;
  readonly role: string;
  readonly shared: Shared;
}

// Until the media are loaded, only their absence can't be told.
function copyOpens({ items, variants }: Post, { assets, loading }: Shared): boolean {
  const versions = [items, ...variants.map((variant) => variant.items)];
  return versions.every((version) => {
    const problem = contentProblem(version, assets);
    return problem === null || (loading && problem === 'media_unavailable');
  });
}

// The way out has to be one that this page has for this role: "Edit", "Duplicate" or none. A copy is none for a channel
// where a part is live, because it would send that part again, and for a post that the composer can't open.
function problemText({ post, destination, role, shared }: ProblemProps, code: string): string {
  if (code !== 'media_damaged' || editableBy(role, post)) return issueMessage(code);
  if (destination.state === 'canceled' || !canDuplicate(role)) return m.reason_media_damaged();
  return sentIssueMessage(code, destination.publishedAt === null && copyOpens(post, shared));
}

function Problem(props: ProblemProps) {
  const code = props.destination.lastErrorCode;
  if (code === null) return null;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p className="text-destructive">{problemText(props, code)}</p>
      <details className="text-muted-foreground">
        <summary className="cursor-pointer">{m.technical_details()}</summary>
        <p className="mt-1 font-mono text-xs">{code}</p>
      </details>
    </div>
  );
}

interface StoppableProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly destination: Destination;
}

function Stoppable({ workspaceId, post, destination }: StoppableProps) {
  const stop = stopOf(post, destination);
  if (stop === null) return null;
  return (
    <CancelRest workspaceId={workspaceId} postId={post.id} destination={destination} stop={stop} />
  );
}

interface DestinationsProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly role: string;
  readonly channels: ReadonlyMap<string, Channel>;
  readonly shared: Shared;
}

export function Destinations({ workspaceId, post, role, channels, shared }: DestinationsProps) {
  if (post.destinations.length === 0) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-[13px] text-muted-foreground">
        {m.post_destinations_title()}
      </h2>
      <ul className="flex flex-col">
        {post.destinations.map((destination) => (
          <DestinationRow
            key={destination.id}
            destination={destination}
            channel={channels.get(destination.accountId)}
            main={post.items[0]}
            custom={ownItems(post, destination)}
            deciding={post.approval?.state === 'open'}
            problem={<Problem post={post} destination={destination} role={role} shared={shared} />}
            shared={shared}
            cancelRest={
              CANCEL_ROLES.has(role) ? (
                <Stoppable workspaceId={workspaceId} post={post} destination={destination} />
              ) : null
            }
            shortLinks={
              <ShortLinks
                workspaceId={workspaceId}
                postId={post.id}
                destinationId={destination.id}
                counted={shared.stats && destination.publishedAt !== null}
                format={shared.format}
              />
            }
          />
        ))}
      </ul>
    </section>
  );
}
