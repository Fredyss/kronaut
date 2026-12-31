import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../i18n/post.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { httpsUrl } from '../../../records/posts/destinations.ts';
import type { Destination } from '../../../records/posts/queries.ts';

type Settings = Destination['settings'];

interface Fact {
  readonly label: string | null;
  readonly value: string;
  readonly isLink?: boolean;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function visibility(privacy: unknown): string {
  if (privacy === 'private') return m.fact_private();
  if (privacy === 'unlisted') return m.fact_unlisted();
  return privacy === undefined || privacy === 'public' ? m.fact_public() : String(privacy);
}

function audience(madeForKids: unknown): string {
  if (typeof madeForKids !== 'boolean') return m.fact_channel_default();
  return madeForKids ? m.fact_kids() : m.fact_not_kids();
}

function videoTags(tags: unknown): Fact[] {
  if (!Array.isArray(tags) || tags.length === 0) return [];
  return [{ label: m.fact_youtube_tags(), value: tags.map(String).join(', ') }];
}

function youtubeFacts({ title, privacy, madeForKids, tags }: Settings): Fact[] {
  return [
    { label: m.fact_title(), value: text(title) ?? m.fact_missing() },
    { label: m.fact_visibility(), value: visibility(privacy) },
    { label: m.fact_audience(), value: audience(madeForKids) },
    ...videoTags(tags),
  ];
}

function pinterestFacts({ boardId, title, link }: Settings, channel: Channel | undefined): Fact[] {
  const board = text(boardId);
  const known = channel?.settingOptions.boardId?.find((option) => option.value === board);
  return [
    { label: m.fact_board(), value: known?.label ?? board ?? m.fact_missing() },
    { label: m.fact_title(), value: text(title) ?? m.fact_missing() },
    { label: m.fact_link(), value: text(link) ?? m.fact_missing(), isLink: true },
  ];
}

function discordFacts({ silent, pingEveryone }: Settings): Fact[] {
  return [
    ...(silent === true ? [{ label: null, value: m.fact_silent() }] : []),
    ...(pingEveryone === true ? [{ label: null, value: m.fact_ping() }] : []),
  ];
}

function tiktokFacts({ coverTimestampMs }: Settings, locale: string): Fact[] {
  if (typeof coverTimestampMs !== 'number') return [];
  const seconds = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  return [
    { label: null, value: m.fact_cover({ seconds: seconds.format(coverTimestampMs / 1000) }) },
  ];
}

function factsOf(
  { provider, settings }: Destination,
  channel: Channel | undefined,
  locale: string,
): readonly Fact[] {
  switch (provider) {
    case 'youtube':
      return youtubeFacts(settings);
    case 'pinterest':
      return pinterestFacts(settings, channel);
    case 'discord':
    case 'discord_bot':
      return discordFacts(settings);
    case 'tiktok':
      return tiktokFacts(settings, locale);
    default:
      return [];
  }
}

function Value({ value, isLink = false }: Omit<Fact, 'label'>) {
  const href = isLink ? httpsUrl(value) : null;
  if (href === null) return value;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all underline underline-offset-4"
    >
      {value}
    </a>
  );
}

export function Facts({
  destination,
  channel,
}: {
  readonly destination: Destination;
  readonly channel: Channel | undefined;
}) {
  const { locale } = useLocale();
  const facts = factsOf(destination, channel, locale);
  if (facts.length === 0) return null;
  const named = facts.flatMap(({ label, ...fact }) => (label === null ? [] : [{ label, ...fact }]));
  return (
    <>
      {named.length === 0 ? null : (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-sm">
          {named.map(({ label, ...fact }) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words">
                <Value {...fact} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {facts
        .filter(({ label }) => label === null)
        .map(({ value }) => (
          <p key={value} className="text-sm">
            {value}
          </p>
        ))}
    </>
  );
}
