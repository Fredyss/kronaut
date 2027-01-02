import {
  checkText,
  type TextRules,
  toPlainText,
  type ValidationIssue,
} from '@kronaut/compose/text';
import { useEffect } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import { PostCostNote } from '../cost/post-cost.tsx';
import { DuplicateTextNote } from '../duplicate/duplicate-text.tsx';
import {
  checkCover,
  checkTotal,
  checkVideo,
  type VideoMeta,
  videoIssueLine,
} from '../media/video-rules.ts';
import type { ImageFacts, MediaFacts } from './choice.ts';
import {
  type ItemDoc,
  type LimitItem,
  type PostTypeRules,
  postTypeFor,
  takesItem,
} from './items.ts';
import { Usage } from './usage.tsx';

export interface LimitTarget {
  readonly channel: Channel;
  readonly doc: Doc;
  readonly media: MediaFacts;
  readonly video: VideoMeta | null;
  readonly cover?: ImageFacts | null;
  readonly shown: boolean;
  readonly items: readonly ItemDoc[];
}

export interface TextLimitsProps {
  readonly targets: readonly LimitTarget[];
  readonly issuesId: string;
  readonly note: string | null;
  readonly onIssuesChange: (flagged: readonly string[]) => void;
}

type Rules = TextRules & { readonly forbidden?: string };

interface Target {
  readonly channel: Channel;
  readonly rules: Rules;
  readonly key: string;
  readonly text: string;
  readonly shown: boolean;
  readonly video: readonly ValidationIssue[];
  readonly item: LimitItem | null;
}

interface Entry {
  readonly key: string;
  readonly provider: string;
  readonly label: string;
  readonly rules: Rules;
  readonly text: string;
  readonly video: readonly ValidationIssue[];
  readonly item: LimitItem | null;
}

function mainRules({ text, maxLinks, maxHashtags, maxMentions }: PostTypeRules): TextRules {
  return {
    text,
    ...(maxLinks === null ? {} : { maxLinks }),
    ...(maxHashtags === null ? {} : { maxHashtags }),
    ...(maxMentions === null ? {} : { maxMentions }),
  };
}

function forbiddenIn(rules: Rules, text: string): boolean {
  return [...(rules.forbidden ?? '')].some((char) => text.includes(char));
}

function itemRules(postType: PostTypeRules, item: LimitItem): TextRules | null {
  if (!takesItem(postType, item)) return null;
  if (item.kind === 'thread') return mainRules(postType);
  return postType.comment ? { text: postType.comment.text } : null;
}

function targetFor(target: LimitTarget): Target[] {
  const { channel, doc, video, cover = null, shown } = target;
  const postType = postTypeFor(channel, target.media);
  if (postType === undefined) return [];
  const text = toPlainText(doc);
  const { forbiddenChars: forbidden } = postType;
  const issues = [
    ...(video === null
      ? []
      : [
          ...checkVideo(postType.video, video),
          ...checkTotal(postType.media, target.media.images, video),
        ]),
    ...checkCover(postType.video, cover),
  ];
  const rules = { ...mainRules(postType), ...(forbidden === undefined ? {} : { forbidden }) };
  const main: Target = {
    channel,
    rules,
    key: JSON.stringify([rules, postType.video, text, issues]),
    text,
    shown,
    video: issues,
    item: null,
  };
  const items = target.items.flatMap(({ item, doc: itemDoc }): Target[] => {
    const rules = itemRules(postType, item);
    if (rules === null) return [];
    const itemKey = JSON.stringify([item, rules]);
    return [{ channel, rules, key: itemKey, text: toPlainText(itemDoc), shown, video: [], item }];
  });
  return [main, ...items];
}

interface Group {
  readonly provider: string;
  readonly rules: Rules;
  readonly text: string;
  readonly video: readonly ValidationIssue[];
  readonly item: LimitItem | null;
  readonly names: string[];
}

const scopeOf = (provider: string, item: LimitItem | null) => `${provider} ${JSON.stringify(item)}`;

function entriesFor(targets: readonly Target[], list: (names: string[]) => string): Entry[] {
  const groups = new Map<string, Group>();
  const variants = new Map<string, number>();
  for (const { channel, rules, key, text, video, item } of targets) {
    const id = `${channel.provider} ${key}`;
    const group = groups.get(id);
    if (group !== undefined) {
      group.names.push(channel.displayName);
      continue;
    }
    groups.set(id, {
      provider: channel.provider,
      rules,
      text,
      video,
      item,
      names: [channel.displayName],
    });
    const scope = scopeOf(channel.provider, item);
    variants.set(scope, (variants.get(scope) ?? 0) + 1);
  }
  return [...groups].map(([key, { provider, rules, text, video, item, names }]) => {
    const network = providerUi(provider).name();
    const label =
      variants.get(scopeOf(provider, item)) === 1
        ? network
        : m.compose_limit_channel({ channel: list(names), network });
    return { key, provider, label, rules, text, video, item };
  });
}

function linksLine({ item, label: channel }: Entry, max: number): string {
  if (item?.kind === 'thread') {
    return m.compose_reply_too_many_links({ position: item.position, channel, max });
  }
  return m.compose_limit_too_many_links({ channel, max });
}

function tooLongLine({ item, label: channel }: Entry, count: string, max: string): string {
  if (item === null) return m.compose_limit_too_long({ channel, count, max });
  if (item.kind === 'comment') return m.compose_comment_too_long({ channel, count, max });
  return m.compose_reply_too_long({ position: item.position, channel, count, max });
}

function forbiddenLines({ rules, text, label: channel }: Entry, locale: string): string[] {
  if (!forbiddenIn(rules, text)) return [];
  const chars = new Intl.ListFormat(locale, { type: 'disjunction' }).format([
    ...(rules.forbidden ?? ''),
  ]);
  return [m.compose_limit_forbidden({ channel, chars })];
}

function issueLines(entry: Entry, format: (n: number) => string, locale: string): string[] {
  const video = entry.video.map((issue) => videoIssueLine(issue, entry.label, locale));
  const text = checkText(entry.rules, [{ text: entry.text }]).map((issue) => {
    const max = issue.limit ?? 0;
    switch (issue.code) {
      case 'too_many_links':
        return linksLine(entry, max);
      case 'too_many_hashtags':
        return m.compose_limit_too_many_hashtags({ channel: entry.label, max });
      case 'too_many_mentions':
        return m.compose_limit_too_many_mentions({ channel: entry.label, max });
      default:
        return tooLongLine(entry, format(issue.actual ?? 0), format(max));
    }
  });
  return [...text, ...forbiddenLines(entry, locale), ...video];
}

function useFormat() {
  const { locale } = useLocale();
  return {
    locale,
    format: (value: number) => new Intl.NumberFormat(locale).format(value),
    list: (names: string[]) => new Intl.ListFormat(locale).format(names),
  };
}

export function ItemCounters({
  targets,
  item,
}: {
  readonly targets: readonly LimitTarget[];
  readonly item: LimitItem;
}) {
  const { format, list } = useFormat();
  const same = JSON.stringify(item);
  const entries = entriesFor(
    targets.flatMap(targetFor).filter((t) => t.shown && JSON.stringify(t.item) === same),
    list,
  );
  return entries.length === 0 ? null : (
    <Usage item={item} entries={entries} format={format} list={list} />
  );
}

export default function TextLimits({ targets, issuesId, note, onIssuesChange }: TextLimitsProps) {
  const { locale, format, list } = useFormat();
  const all = targets.flatMap(targetFor);
  const flagged = [
    ...new Set(
      all
        .filter(
          ({ rules, text, video }) =>
            video.length > 0 || checkText(rules, [{ text }]).length > 0 || forbiddenIn(rules, text),
        )
        .map(({ channel }) => channel.id),
    ),
  ].join(' ');
  const entries = entriesFor(
    all.filter((target) => target.shown),
    list,
  );
  const issues = entries.flatMap((entry) =>
    issueLines(entry, format, locale).map((line, index) => ({
      key: `${entry.key}-${index}`,
      line,
    })),
  );

  useEffect(
    () => onIssuesChange(flagged === '' ? [] : flagged.split(' ')),
    [flagged, onIssuesChange],
  );
  useEffect(() => () => onIssuesChange([]), [onIssuesChange]);

  if (entries.length === 0 && note === null) return null;
  return (
    <div className="flex flex-col gap-2">
      <Usage
        item={null}
        entries={entries.filter((entry) => entry.item === null)}
        format={format}
        list={list}
      />
      <PostCostNote targets={targets} />
      <DuplicateTextNote targets={targets} />
      <div id={issuesId} role="status">
        <ul className="flex flex-col gap-0.5 text-destructive text-sm">
          {issues.map(({ key, line }) => (
            <li key={key}>{line}</li>
          ))}
          {note === null ? null : <li>{note}</li>}
        </ul>
      </div>
    </div>
  );
}
