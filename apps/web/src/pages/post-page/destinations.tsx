import type { ReactNode } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { issueMessage } from '../../composer/compose/issues.ts';
import { ShortLinks } from '../../content/short-links/post-links.tsx';
import { m as postText } from '../../i18n/post.ts';
import type { Channel } from '../../records/channels/queries.ts';
import { httpsUrl, stateLabel } from '../../records/posts/destinations.ts';
import { docParagraphs, docText, isBlank, toDoc } from '../../records/posts/doc.ts';
import { shownSignature } from '../../records/posts/post-signature.ts';
import type { Destination, Post } from '../../records/posts/queries.ts';
import { CopyLink } from './copy-link.tsx';

type Item = Post['items'][number];

function Content({ item }: { readonly item: Item }) {
  const media = item.media.length;
  return (
    <>
      <div className="flex flex-col gap-2 whitespace-pre-wrap break-words text-sm">
        {docParagraphs(item.doc).map((paragraph) => (
          <p key={paragraph.key} className="min-h-[1lh]">
            {paragraph.text}
          </p>
        ))}
      </div>
      {media === 0 ? null : (
        <p className="text-muted-foreground text-sm">{m.post_images({ count: media })}</p>
      )}
    </>
  );
}

function itemLabel({ role, position }: Item): string | null {
  if (role === 'thread') return postText.item_reply({ position });
  return role === 'comment' ? postText.item_first_comment() : null;
}

export function Contents({ items }: { readonly items: readonly Item[] }) {
  return items.map((item) => {
    const label = itemLabel(item);
    if (label === null) return <Content key={item.position} item={item} />;
    return (
      <section
        key={item.position}
        aria-label={label}
        className="flex flex-col gap-2 border-t pt-3 text-sm"
      >
        <h3 className="font-medium text-muted-foreground text-xs">{label}</h3>
        <Content item={item} />
      </section>
    );
  });
}

function signatureText(
  destination: Destination,
  channel: Channel | undefined,
  main: Item | undefined,
) {
  const signature = shownSignature(destination, channel);
  return signature === null || isBlank(toDoc(main?.doc)) ? null : docText(signature);
}

function DestinationRow({
  destination,
  channel,
  main,
  custom,
  deciding,
  format,
  shortLinks,
}: {
  readonly destination: Destination;
  readonly channel: Channel | undefined;
  readonly main: Item | undefined;
  readonly custom: readonly Item[] | undefined;
  readonly deciding: boolean;
  readonly format: (iso: string) => string;
  readonly shortLinks: ReactNode;
}) {
  const link = httpsUrl(destination.remoteUrl);
  const signature = signatureText(destination, channel, custom?.[0] ?? main);
  const error = destination.lastErrorCode;
  return (
    <li className="flex flex-wrap items-start gap-3 rounded-xl border bg-card p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-muted-foreground text-xs">
          {providerUi(destination.provider).name()}
        </span>
        <span className="truncate font-medium">
          {channel?.displayName ?? providerUi(destination.provider).name()}
        </span>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-sm">
          {destination.publishedAt === null ? null : (
            <span>{m.post_published_at({ when: format(destination.publishedAt) })}</span>
          )}
          {destination.publishedAt !== null || destination.scheduledAt === null ? null : (
            <span>{m.post_scheduled_at({ when: format(destination.scheduledAt) })}</span>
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
        {error === null ? null : (
          <div className="flex flex-col gap-1 text-sm">
            <p className="text-destructive">{issueMessage(error)}</p>
            <details className="text-muted-foreground">
              <summary className="cursor-pointer">{m.technical_details()}</summary>
              <p className="mt-1 font-mono text-xs">{error}</p>
            </details>
          </div>
        )}
        {signature === null ? null : (
          <p className="whitespace-pre-wrap break-words text-muted-foreground text-sm">
            {m.post_signature({ text: signature })}
          </p>
        )}
        {shortLinks}
        {custom === undefined ? null : (
          <details className="text-sm" open={deciding}>
            <summary className="cursor-pointer text-muted-foreground">
              {m.post_customized()}
            </summary>
            <div className="mt-2 flex flex-col gap-2">
              <Contents items={custom} />
            </div>
          </details>
        )}
      </div>
      <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">
        {stateLabel(destination.state)}
      </span>
    </li>
  );
}

interface DestinationsProps {
  readonly workspaceId: string;
  readonly post: Post;
  readonly channels: ReadonlyMap<string, Channel>;
  readonly format: (iso: string) => string;
}

export function Destinations({ workspaceId, post, channels, format }: DestinationsProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium text-lg">{m.post_destinations_title()}</h2>
      <ul className="flex flex-col gap-3">
        {post.destinations.map((destination) => (
          <DestinationRow
            key={destination.id}
            destination={destination}
            channel={channels.get(destination.accountId)}
            main={post.items[0]}
            custom={
              destination.variant === null ? undefined : post.variants[destination.variant]?.items
            }
            deciding={post.approval?.state === 'open'}
            format={format}
            shortLinks={
              <ShortLinks
                workspaceId={workspaceId}
                postId={post.id}
                destinationId={destination.id}
              />
            }
          />
        ))}
      </ul>
    </section>
  );
}
