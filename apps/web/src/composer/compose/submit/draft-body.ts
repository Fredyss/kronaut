import type { PostsCreateData } from '@kronaut/sdk';
import type {
  ComposeContent,
  ComposeCover,
  ComposeDestination,
  ComposeImage,
  ComposeInput,
  ComposePart,
} from './compose-input.ts';

export type DraftBody = PostsCreateData['body'];

type DraftInput = Pick<ComposeInput, 'content' | 'variants' | 'destinations'>;

type DraftItem = DraftBody['items'][0];

function withAlt(mediaId: string, alt: string) {
  const altText = alt.trim().normalize('NFC');
  return altText === '' ? { mediaId } : { mediaId, altText };
}

type Ids = ReadonlyMap<string, string>;

function uploadedId(ids: Ids, { id }: ComposeImage): string {
  const mediaId = ids.get(id);
  if (mediaId === undefined) throw new Error(`image ${id} was not uploaded`);
  return mediaId;
}

function coverBody(cover: ComposeCover, ids: Ids) {
  return cover.kind === 'image' ? { mediaId: uploadedId(ids, cover.image) } : { atMs: cover.atMs };
}

export function filesOf({ images, video }: ComposeContent): readonly ComposeImage[] {
  return video?.cover?.kind === 'image' ? [video.cover.image] : images;
}

function mainMedia(content: ComposeContent, ids: Ids) {
  const { video } = content;
  if (video !== null) {
    const cover = video.cover ? { cover: coverBody(video.cover, ids) } : {};
    return [{ ...withAlt(video.id, video.altText), ...cover }];
  }
  return content.images.map((image) => withAlt(uploadedId(ids, image), image.altText));
}

function laterItem(role: 'thread' | 'comment', { doc, delayMinutes }: ComposePart): DraftItem {
  return { role, doc: { ...doc }, media: [], ...(delayMinutes == null ? {} : { delayMinutes }) };
}

function toItems(content: ComposeContent, ids: Ids): DraftItem[] {
  const main: DraftItem = { role: 'main', doc: { ...content.doc }, media: mainMedia(content, ids) };
  const replies = content.replies.map((reply) => laterItem('thread', reply));
  const { comment } = content;
  const last = comment === null ? [] : [laterItem('comment', comment)];
  return [main, ...replies, ...last];
}

function toDestination(destination: ComposeDestination) {
  const { accountId, publishType, variant, settings, deliveryMode, skipSignature } = destination;
  const { sourceGroupId } = destination;
  return {
    accountId,
    publishType,
    ...(settings === undefined ? {} : { settings }),
    ...(deliveryMode === undefined ? {} : { deliveryMode }),
    ...(variant === null ? {} : { variant }),
    ...(skipSignature === undefined ? {} : { skipSignature }),
    ...(sourceGroupId === undefined ? {} : { sourceGroupId }),
  };
}

export function draftBody(input: DraftInput, ids: Ids): DraftBody {
  const variants = input.variants.map((v) => ({ items: toItems(v, ids) }));
  return {
    items: toItems(input.content, ids),
    ...(variants.length === 0 ? {} : { variants }),
    destinations: input.destinations.map(toDestination),
  };
}

export function formFingerprint(input: DraftInput): string {
  const images = [input.content, ...input.variants].flatMap(filesOf);
  return JSON.stringify(draftBody(input, new Map(images.map(({ id }) => [id, id]))));
}
