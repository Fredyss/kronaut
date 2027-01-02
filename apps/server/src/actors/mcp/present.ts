import * as z from 'zod';
import {
  MadeImageResult,
  PostStatusResult,
  PreviewDestination,
  PreviewItem,
  PreviewResult,
  type ValidationResult,
} from './results.ts';
import { maybeUntrusted, untrusted, untrustedDoc } from './untrusted.ts';

const Destination = PostStatusResult.shape.destinations.element;

// A replayed reply stored before approval, nextPartAt or coverResult existed has no such key; treat it as none.
const PostStatus = PostStatusResult.extend({
  title: z.string().nullable(),
  approval: PostStatusResult.shape.approval.optional().transform((value) => value ?? null),
  destinations: z.array(
    Destination.extend({
      nextPartAt: Destination.shape.nextPartAt.optional().transform((value) => value ?? null),
      coverResult: Destination.shape.coverResult.optional().transform((value) => value ?? null),
    }),
  ),
});

export function postStatus(body: unknown) {
  const post = PostStatus.parse(body);
  return { ...post, title: maybeUntrusted('post', post.title) };
}

export function madeImage(body: unknown) {
  return MadeImageResult.parse(body);
}

const Option = z.looseObject({ value: z.string(), label: z.string() });
const Signature = z.object({
  id: z.string(),
  name: z.string(),
  doc: z.record(z.string(), z.unknown()),
});
const Channel = z.looseObject({
  handle: z.string().nullable(),
  displayName: z.string(),
  profileUrl: z.string().nullable(),
  signature: Signature.nullable(),
  settingOptions: z.record(z.string(), z.array(Option)),
});
const Channels = z.looseObject({ items: z.array(Channel) });

function signatureOf({ id, name, doc }: z.output<typeof Signature>) {
  return { id, name: untrusted('post', name), text: untrustedDoc(doc) };
}

export function channelList(body: unknown) {
  const { items } = Channels.parse(body);
  return {
    items: items.map((channel) => ({
      ...channel,
      handle: maybeUntrusted('provider', channel.handle),
      displayName: untrusted('provider', channel.displayName),
      profileUrl:
        channel.profileUrl === null ? null : (URL.parse(channel.profileUrl)?.href ?? null),
      signature: channel.signature === null ? null : signatureOf(channel.signature),
      settingOptions: Object.fromEntries(
        Object.entries(channel.settingOptions).map(([name, options]) => [
          name,
          options.map((o) => ({ value: o.value, label: untrusted('provider', o.label) })),
        ]),
      ),
    })),
  };
}

const Preflight = PreviewResult.extend({
  destinations: z.array(
    PreviewDestination.extend({ items: z.array(PreviewItem.extend({ text: z.string() })) }),
  ),
});

export function validation(body: unknown) {
  const { postId, version, issues } = Preflight.parse(body);
  return { postId, version, valid: issues.length === 0, issues } satisfies z.input<
    typeof ValidationResult
  >;
}

export function preview(body: unknown) {
  const preflight = Preflight.parse(body);
  return {
    ...preflight,
    destinations: preflight.destinations.map((d) => ({
      ...d,
      items: d.items.map((item) => ({ ...item, text: untrusted('post', item.text) })),
    })),
  };
}

export function asIs(body: unknown): unknown {
  return body;
}

const Tag = z.looseObject({ name: z.string() });
const PostItem = z.looseObject({
  title: z.string().nullable(),
  excerpt: z.string(),
  tags: z.array(Tag),
});
const Posts = z.looseObject({ items: z.array(PostItem) });

const MediaItem = z.looseObject({ altText: z.string().nullable() });
const Media = z.looseObject({ items: z.array(MediaItem) });

export function mediaList(body: unknown): unknown {
  const list = Media.parse(body);
  return {
    ...list,
    items: list.items.map((item) => ({ ...item, altText: maybeUntrusted('post', item.altText) })),
  };
}

const TopPost = z.looseObject({ excerpt: z.string().nullable() });
const Summary = z.looseObject({ topPosts: z.array(TopPost) });

export function summary(body: unknown): unknown {
  const read = Summary.parse(body);
  return {
    ...read,
    topPosts: read.topPosts.map((post) => ({
      ...post,
      excerpt: maybeUntrusted('post', post.excerpt),
    })),
  };
}

export function postList(body: unknown): unknown {
  const list = Posts.parse(body);
  return {
    ...list,
    items: list.items.map((post) => ({
      ...post,
      title: maybeUntrusted('post', post.title),
      excerpt: untrusted('post', post.excerpt),
      tags: post.tags.map((tag) => ({ ...tag, name: untrusted('post', tag.name) })),
    })),
  };
}
