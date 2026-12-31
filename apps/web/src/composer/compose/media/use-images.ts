import { useLocale } from '../../../base/locale/context.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { PickedImage } from '../content/contents.ts';
import { fileProblem, MAX_IMAGE_BYTES, MAX_IMAGES, thumbnail } from './media.ts';

type ImageList = readonly PickedImage[];

type NewImage = PickedImage & { readonly file: File };

export type FilePatch = Partial<Omit<PickedImage, 'id' | 'altText'>>;

export interface ImageTarget {
  readonly images: ImageList;
  readonly edit: (change: (images: ImageList) => ImageList) => void;
  readonly patchFile: (id: string, patch: FilePatch) => void;
  readonly replace: (id: string, by: string) => void;
}

function swap(images: ImageList, index: number, offset: -1 | 1): ImageList {
  const target = index + offset;
  const a = images[index];
  const b = images[target];
  if (a === undefined || b === undefined) return images;
  const next = [...images];
  next[index] = b;
  next[target] = a;
  return next;
}

export function newImage(file: File): NewImage {
  return {
    id: crypto.randomUUID(),
    file,
    facts: file,
    thumb: null,
    altText: '',
    aiGenerated: false,
    damaged: false,
  };
}

export function useImages({ images, edit, patchFile, replace: replaceId }: ImageTarget) {
  const { locale } = useLocale();
  const maxSize = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'megabyte',
    maximumFractionDigits: 0,
  }).format(MAX_IMAGE_BYTES / 1024 / 1024);

  const problemOf = (file: File): string | null => {
    const problem = fileProblem(file);
    if (problem === null) return null;
    return problem === 'type'
      ? composeText.compose_image_bad_type({ name: file.name })
      : composeText.compose_image_too_big({ name: file.name, max: maxSize });
  };
  const draw = (id: string, file: File) => {
    void thumbnail(file).then((thumb) => {
      if (thumb !== null) patchFile(id, { thumb });
    });
  };
  const pick = (files: readonly File[]): string[] => {
    const found: string[] = [];
    const accepted: NewImage[] = [];
    const room = MAX_IMAGES - images.length;
    for (const file of files) {
      const problem = problemOf(file);
      if (problem !== null) found.push(problem);
      else if (accepted.length >= room) {
        found.push(composeText.compose_images_limit({ count: MAX_IMAGES }));
        break;
      } else accepted.push(newImage(file));
    }
    if (accepted.length === 0) return found;
    edit((current) => [...current, ...accepted]);
    for (const image of accepted) draw(image.id, image.file);
    return found;
  };
  // Takes the place of a damaged image in the whole post. The server knows the same file again. It is uploaded when the
  // post is saved and can fail then, so another file can take its place too.
  const replace = (id: string, by: string, file: File): string[] => {
    const problem = problemOf(file);
    if (problem !== null) return [problem];
    replaceId(id, by);
    patchFile(by, { file, facts: file, thumb: null, damaged: false, replaced: true });
    draw(by, file);
    return [];
  };
  const setAlt = (id: string, altText: string) =>
    edit((current) => current.map((item) => (item.id === id ? { ...item, altText } : item)));
  const setAi = (id: string, aiGenerated: boolean) => patchFile(id, { aiGenerated });
  const move = (index: number, offset: -1 | 1) => edit((current) => swap(current, index, offset));
  const remove = (id: string) => edit((current) => current.filter((item) => item.id !== id));
  return { images, maxSize, pick, replace, setAlt, setAi, move, remove };
}

export type ImagesState = ReturnType<typeof useImages>;
