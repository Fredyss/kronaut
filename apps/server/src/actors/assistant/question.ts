export const BRIEF_MAX = 4_000;
export const TEXT_MAX = 10_000;
export const CHANNELS_MAX = 10;
export const IMAGES_MAX = 4;
export const POSTS_MAX = 7;
export const TEXTS_MAX = 20;

export interface Brief {
  readonly kind: 'brief';
  readonly brief: string;
  readonly posts: number;
  readonly channelIds: readonly string[];
  readonly mediaIds: readonly string[];
}

export interface Rewrite {
  readonly kind: 'rewrite';
  readonly text: string;
  readonly channelId: string;
  readonly writtenForChannelIds: readonly string[];
}

export type Question = Brief | Rewrite;

export interface NamedId {
  readonly path: string;
  readonly publicId: string;
}

function listed(field: string, ids: readonly string[]): NamedId[] {
  return ids.map((publicId, index) => ({ path: `body.${field}.${index}`, publicId }));
}

export function namedChannels(question: Question): NamedId[] {
  if (question.kind === 'brief') return listed('channelIds', question.channelIds);
  return [
    { path: 'body.channelId', publicId: question.channelId },
    ...listed('writtenForChannelIds', question.writtenForChannelIds),
  ];
}

export function namedImages(question: Question): NamedId[] {
  return question.kind === 'brief' ? listed('mediaIds', question.mediaIds) : [];
}
