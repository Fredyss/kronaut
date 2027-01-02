import { type Doc, EMPTY_DOC } from '../../../records/posts/doc.ts';
import type { ImageFacts } from './choice.ts';

export interface PickedImage {
  readonly id: string;
  readonly file: File | null;
  readonly facts: ImageFacts;
  readonly thumb: string | null;
  readonly altText: string;
  readonly aiGenerated: boolean;
  readonly damaged: boolean;
  readonly replaced?: boolean;
}

export interface LaterPart {
  readonly doc: Doc;
  readonly delayMinutes?: number | null;
}

export interface Reply extends LaterPart {
  readonly id: string;
}

// The source is kept with the moment, so its picture can be shown before Kronaut has taken it out of the video.
export type Cover =
  | { readonly kind: 'image'; readonly image: PickedImage }
  | { readonly kind: 'moment'; readonly atMs: number; readonly source: string };

export interface PickedVideo {
  readonly id: string;
  readonly altText: string;
  readonly cover?: Cover | null;
}

export interface Content {
  readonly doc: Doc;
  readonly images: readonly PickedImage[];
  readonly video: PickedVideo | null;
  readonly replies: readonly Reply[];
  readonly comment: LaterPart | null;
}

export interface Contents {
  readonly base: Content;
  readonly customized: ReadonlyMap<string, Content>;
}

export type ContentKey = string | null;

export const EMPTY_CONTENTS: Contents = {
  base: { doc: EMPTY_DOC, images: [], video: null, replies: [], comment: null },
  customized: new Map(),
};

export function startingWith(image: PickedImage | undefined): Contents {
  if (image === undefined) return EMPTY_CONTENTS;
  return { ...EMPTY_CONTENTS, base: { ...EMPTY_CONTENTS.base, images: [image] } };
}

export function customize(contents: Contents, channelId: string): Contents {
  if (contents.customized.has(channelId)) return contents;
  const copy: Content = {
    doc: contents.base.doc,
    images: contents.base.images.map((image) => ({ ...image })),
    video: contents.base.video,
    replies: contents.base.replies.map((reply) => ({ ...reply })),
    comment: contents.base.comment,
  };
  return { ...contents, customized: new Map(contents.customized).set(channelId, copy) };
}

export function reset(contents: Contents, channelId: string): Contents {
  if (!contents.customized.has(channelId)) return contents;
  const customized = new Map(contents.customized);
  customized.delete(channelId);
  return { ...contents, customized };
}

export function effective(contents: Contents, channelId: string): Content {
  return contents.customized.get(channelId) ?? contents.base;
}

export function contentOf(contents: Contents, key: ContentKey): Content | undefined {
  return key === null ? contents.base : contents.customized.get(key);
}

export function editContent(
  contents: Contents,
  key: ContentKey,
  edit: (content: Content) => Content,
): Contents {
  if (key === null) return { ...contents, base: edit(contents.base) };
  const current = contents.customized.get(key);
  if (current === undefined) return contents;
  return { ...contents, customized: new Map(contents.customized).set(key, edit(current)) };
}

function editEach(contents: Contents, edit: (content: Content) => Content): Contents {
  const customized = new Map<string, Content>();
  for (const [key, content] of contents.customized) customized.set(key, edit(content));
  return { base: edit(contents.base), customized };
}

export function allContents({ base, customized }: Contents): Content[] {
  return [base, ...customized.values()];
}

function editCover(
  video: PickedVideo | null,
  edit: (image: PickedImage) => PickedImage,
): PickedVideo | null {
  if (video?.cover?.kind !== 'image') return video;
  return { ...video, cover: { ...video.cover, image: edit(video.cover.image) } };
}

export function editImages(
  contents: Contents,
  edit: (image: PickedImage) => PickedImage,
): Contents {
  return editEach(contents, (content) => ({
    ...content,
    images: content.images.map(edit),
    video: editCover(content.video, edit),
  }));
}

// A moment belongs to the file it was picked from; an image fits any video.
function withFile({ altText, cover }: PickedVideo, id: string): PickedVideo {
  return { id, altText, cover: cover?.kind === 'image' ? cover : null };
}

export function replaceMedia(contents: Contents, id: string, by: string): Contents {
  const swap = (image: PickedImage) => (image.id === id ? { ...image, id: by } : image);
  return editEach(contents, (content) => ({
    ...content,
    images: content.images.map(swap),
    video: content.video?.id === id ? withFile(content.video, by) : editCover(content.video, swap),
  }));
}
