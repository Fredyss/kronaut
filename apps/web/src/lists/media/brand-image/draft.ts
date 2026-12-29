import type { BrandImagesGetResponse, BrandImagesMakeData } from '@kronaut/sdk';
import type { PreviewBody } from '../../../records/brands/style/preview.ts';
import type {
  Background,
  BrandStyle,
  Catalogue,
  Layout,
} from '../../../records/brands/style/styles.ts';

export type ImageBody = BrandImagesMakeData['body'];
export type Format = ImageBody['format'];
export type Note = BrandImagesGetResponse;

export interface ImageDraft {
  readonly brandId: string | null;
  readonly layout: string | null;
  readonly format: Format;
  readonly background: Background | null;
  readonly texts: Readonly<Record<string, string>>;
  readonly photoId: string | null;
  readonly basedOn: string | null;
}

// What the draft comes to with the brand's style as it is now: a layout or a colour that the style
// no longer has falls back to one it has. A lost brand has no fallback: words written for one brand
// never move to another by themselves.
export interface Setup {
  readonly style: BrandStyle;
  readonly layouts: readonly Layout[];
  readonly layout: Layout;
  readonly background: Background | null;
}

const EMPTY: ImageDraft = {
  brandId: null,
  layout: null,
  format: 'portrait',
  background: null,
  texts: {},
  photoId: null,
  basedOn: null,
};

export function draftFrom(note: Note | null): ImageDraft {
  if (note === null) return EMPTY;
  return {
    brandId: note.brandId,
    layout: note.layout,
    format: note.format as Format,
    background: note.background,
    texts: note.texts,
    photoId: note.photoId,
    basedOn: note.mediaId,
  };
}

export function setupOf(
  draft: ImageDraft,
  styles: readonly BrandStyle[],
  catalogue: Catalogue,
): Setup | null {
  const style =
    draft.brandId === null ? styles[0] : styles.find(({ brandId }) => brandId === draft.brandId);
  if (style === undefined) return null;
  const layouts = catalogue.layouts.filter(({ id }) => style.layouts.includes(id));
  const layout = layouts.find(({ id }) => id === draft.layout) ?? layouts[0];
  if (layout === undefined) return null;
  const background =
    style.backgrounds.find((name) => name === draft.background) ?? style.backgrounds[0] ?? null;
  return { style, layouts, layout, background };
}

function textsOf(draft: ImageDraft, { texts }: Layout): Record<string, string> {
  const filled = texts.map(
    ({ id }) => [id, (draft.texts[id] ?? '').normalize('NFC').trim()] as const,
  );
  return Object.fromEntries(filled.filter(([, text]) => text !== ''));
}

function photoOf(draft: ImageDraft, { photo }: Layout) {
  return photo === 'none' || draft.photoId === null ? {} : { photoId: draft.photoId };
}

export function bodyOf(draft: ImageDraft, { style, layout, background }: Setup): ImageBody {
  return {
    brandId: style.brandId,
    layout: layout.id as ImageBody['layout'],
    format: draft.format,
    texts: textsOf(draft, layout),
    ...photoOf(draft, layout),
    ...(background === null ? {} : { background }),
    ...(draft.basedOn === null ? {} : { basedOn: draft.basedOn }),
  };
}

// Counted as the server does: whole characters, any run of spaces as one, and none that draw nothing.
const SPACES = /[\s\u0085]+/gu;
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Co}\p{Default_Ignorable_Code_Point}]/gu;

export function lengthOf(text: string): number {
  const seen = text.replaceAll('\uFEFF', '').replace(SPACES, ' ').replace(INVISIBLE, '');
  const drawn = seen.replace(/ +/gu, ' ').normalize('NFC').trim();
  return [...drawn].length;
}

export function isComplete(body: ImageBody, { layout }: Setup): boolean {
  const texts = layout.texts.every(({ id, required, maxLength }) => {
    const text = body.texts[id];
    const length = text === undefined ? 0 : lengthOf(text);
    return length <= maxLength && (length > 0 || !required);
  });
  return texts && (layout.photo !== 'required' || body.photoId !== undefined);
}

// A needed text that is still empty shows its name, so the layout can be seen from the start.
export function previewOf(
  { basedOn: _basedOn, ...body }: ImageBody,
  { layout }: Setup,
  nameOf: (textId: string) => string,
): PreviewBody {
  const names = layout.texts
    .filter(({ required }) => required)
    .map(({ id }) => [id, nameOf(id)] as const);
  return { ...body, texts: { ...Object.fromEntries(names), ...body.texts } };
}
