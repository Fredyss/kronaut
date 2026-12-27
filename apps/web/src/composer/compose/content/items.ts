import type { Channel } from '../../../records/channels/queries.ts';
import { type Doc, EMPTY_DOC } from '../../../records/posts/doc.ts';
import { choiceFor, type MediaFacts } from './choice.ts';
import type { Content, Reply } from './contents.ts';

const MAX_REPLIES = 24;

export type PostTypeRules = Channel['postTypes'][number];

export function postTypeFor(channel: Channel, media: MediaFacts): PostTypeRules | undefined {
  const choice = choiceFor(channel, media);
  if (choice.kind !== 'ok') return undefined;
  return channel.postTypes.find((candidate) => candidate.id === choice.publishType);
}

export type LimitItem =
  | { readonly kind: 'thread'; readonly position: number }
  | { readonly kind: 'comment' };

export interface ItemDoc {
  readonly item: LimitItem;
  readonly doc: Doc;
  readonly delayMinutes: number | null;
}

export function itemDocs({ replies, comment }: Content): ItemDoc[] {
  const threads = replies.map(
    ({ doc, delayMinutes = null }, index): ItemDoc => ({
      item: { kind: 'thread', position: index + 1 },
      doc,
      delayMinutes,
    }),
  );
  if (comment === null) return threads;
  const { doc, delayMinutes = null } = comment;
  return [...threads, { item: { kind: 'comment' }, doc, delayMinutes }];
}

const DELAYS_MAX_MINUTES = 1440;

export function delaysTooLong(content: Content): boolean {
  const total = itemDocs(content).reduce((sum, { delayMinutes }) => sum + (delayMinutes ?? 0), 0);
  return total > DELAYS_MAX_MINUTES;
}

export function takesItem({ thread, comment }: PostTypeRules, item: LimitItem): boolean {
  if (item.kind === 'comment') return Boolean(comment);
  return Boolean(thread && item.position <= thread.maxItems);
}

export interface ItemSupport {
  readonly maxReplies: number;
  readonly comment: boolean;
}

export function itemSupport(rules: readonly (PostTypeRules | undefined)[]): ItemSupport {
  const max = Math.max(0, ...rules.map((postType) => postType?.thread?.maxItems ?? 0));
  return {
    maxReplies: Math.min(MAX_REPLIES, max),
    comment: rules.some((postType) => Boolean(postType?.comment)),
  };
}

export function mainOnly(postType: PostTypeRules, content: Content): boolean {
  return (
    (content.replies.length > 0 && !postType.thread) ||
    (content.comment !== null && !postType.comment)
  );
}

export type PartChange = { readonly doc: Doc } | { readonly delayMinutes: number | null };

type Edit = (change: (content: Content) => Content) => void;

export function itemsState(content: Content, edit: Edit, support: ItemSupport) {
  const { replies, comment } = content;
  const withReplies = (change: (replies: readonly Reply[]) => readonly Reply[]) =>
    edit((c) => ({ ...c, replies: change(c.replies) }));
  return {
    replies,
    comment,
    canReply: replies.length < support.maxReplies,
    canComment: support.comment && comment === null,
    addReply: () => withReplies((list) => [...list, { id: crypto.randomUUID(), doc: EMPTY_DOC }]),
    setReply: (id: string, change: PartChange) =>
      withReplies((list) =>
        list.map((reply) => (reply.id === id ? { ...reply, ...change } : reply)),
      ),
    removeReply: (id: string) => withReplies((list) => list.filter((reply) => reply.id !== id)),
    addComment: () => edit((c) => ({ ...c, comment: { doc: EMPTY_DOC } })),
    setComment: (change: PartChange) =>
      edit((c) => (c.comment === null ? c : { ...c, comment: { ...c.comment, ...change } })),
    removeComment: () => edit((c) => ({ ...c, comment: null })),
  };
}
