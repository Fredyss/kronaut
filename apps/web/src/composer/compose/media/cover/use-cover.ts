import { useState } from 'react';
import { m as composeText } from '../../../../i18n/compose.ts';
import type { Cover, PickedImage } from '../../content/contents.ts';
import { fileProblem, thumbnail } from '../media.ts';
import { type FilePatch, type ImagesState, newImage } from '../use-images.ts';

interface CoverTarget {
  // The video in this very text, so a refused file is never named beside another one.
  readonly owner: string;
  readonly cover: Cover | null;
  readonly setCover: (cover: Cover | null) => void;
  readonly patchFile: (id: string, patch: FilePatch) => void;
  readonly images: Pick<ImagesState, 'maxSize' | 'replace'>;
}

export function useCover({ owner, cover, setCover, patchFile, images }: CoverTarget) {
  const [refusal, setRefusal] = useState<{ owner: string; text: string } | null>(null);
  const refuse = (text: string) => setRefusal({ owner, text });
  const set = (next: Cover | null) => {
    setRefusal(null);
    setCover(next);
  };
  const pickImage = (image: PickedImage) => set({ kind: 'image', image });
  const pickFile = (file: File) => {
    const refused = fileProblem(file);
    if (refused === 'type') {
      refuse(composeText.compose_image_bad_type({ name: file.name }));
      return;
    }
    if (refused === 'size') {
      refuse(composeText.compose_image_too_big({ name: file.name, max: images.maxSize }));
      return;
    }
    const image = newImage(file);
    pickImage(image);
    void thumbnail(file).then((thumb) => {
      if (thumb !== null) patchFile(image.id, { thumb });
    });
  };
  const putBack = (file: File) => {
    if (cover?.kind !== 'image') return;
    const [refused] = images.replace(cover.image.id, crypto.randomUUID(), file);
    if (refused === undefined) setRefusal(null);
    else refuse(refused);
  };
  return {
    cover,
    problem: refusal?.owner === owner ? refusal.text : null,
    pickFile,
    putBack,
    pickImage,
    pickMoment: (atMs: number, source: string) => set({ kind: 'moment', atMs, source }),
    setAi: (id: string, aiGenerated: boolean) => patchFile(id, { aiGenerated }),
    remove: () => set(null),
  };
}

export type CoverState = ReturnType<typeof useCover>;
