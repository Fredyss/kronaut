import { useState } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Cover, PickedVideo } from '../content/contents.ts';
import { type CoverState, useCover } from './cover/use-cover.ts';
import { MAX_VIDEO_BYTES, VIDEO_TYPES } from './media.ts';
import type { FilePatch, ImagesState } from './use-images.ts';
import { replaceable, type VideoEntry, type VideosState } from './use-video.ts';
import { formatMegabytes } from './video-text.ts';

export interface VideoSlot {
  readonly id: string;
  readonly entry: VideoEntry;
  readonly remove: () => void;
  readonly setAi: (aiGenerated: boolean) => void;
  readonly altText: string;
  readonly setAlt: (altText: string) => void;
  readonly retry: () => void;
  readonly cover: CoverState;
  // In any version that is saved with this one.
  readonly hasMoment: boolean;
}

interface MediaTarget {
  readonly channelId: string | null;
  readonly images: ImagesState;
  readonly video: PickedVideo | null;
  readonly hasMoment: (videoId: string) => boolean;
  readonly videos: VideosState;
  readonly setVideo: (id: string | null) => void;
  readonly editVideo: (patch: Partial<Pick<PickedVideo, 'altText' | 'cover'>>) => void;
  readonly patchFile: (id: string, patch: FilePatch) => void;
  readonly replaceVideo: (id: string, by: string) => void;
}

const isVideo = (file: File) => file.type.startsWith('video/');

function slotFor(target: MediaTarget, cover: CoverState): VideoSlot | null {
  const { video, videos, setVideo, editVideo } = target;
  const entry = video === null ? undefined : videos.entries.get(video.id);
  if (video === null || entry === undefined) return null;
  const { id, altText } = video;
  return {
    id,
    entry,
    remove: () => setVideo(null),
    setAi: (aiGenerated) => videos.setAi(id, aiGenerated),
    altText,
    setAlt: (value) => editVideo({ altText: value }),
    retry: () => videos.retry(id),
    cover,
    hasMoment: target.hasMoment(id),
  };
}

export function useMedia(target: MediaTarget) {
  const { channelId, images, video, videos, setVideo, editVideo, replaceVideo, patchFile } = target;
  const cover = useCover({
    owner: `${channelId ?? ''}:${video?.id ?? ''}`,
    cover: video?.cover ?? null,
    setCover: (next: Cover | null) => editVideo({ cover: next }),
    patchFile,
    images,
  });
  const { locale } = useLocale();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const maxVideoSize = formatMegabytes(MAX_VIDEO_BYTES, locale);

  const current = video === null ? undefined : videos.entries.get(video.id);
  const replaces = current === undefined ? null : replaceable(current);

  const pickVideo = (file: File, withImages: boolean): string | null => {
    if (withImages || images.images.length > 0) return composeText.compose_media_exclusive();
    if (video !== null && replaces === null) return composeText.compose_video_limit();
    if (!VIDEO_TYPES.includes(file.type))
      return composeText.compose_video_bad_type({ name: file.name });
    if (file.size > MAX_VIDEO_BYTES) {
      return composeText.compose_video_too_big({ name: file.name, max: maxVideoSize });
    }
    const added = videos.add(file, current);
    if (video === null) setVideo(added);
    else replaceVideo(video.id, added);
    return null;
  };
  const pick = (files: readonly File[]) => {
    const picked = files.filter(isVideo);
    const stills = files.filter((file) => !isVideo(file));
    const [first] = picked;
    if (picked.length > 1) setProblems([composeText.compose_video_limit()]);
    else if (first !== undefined) {
      const problem = pickVideo(first, stills.length > 0);
      setProblems(problem === null ? [] : [problem]);
    } else if (video !== null && stills.length > 0)
      setProblems([composeText.compose_media_exclusive()]);
    else setProblems(images.pick(stills));
  };
  const replaceImage = (id: string, by: string, file: File): boolean => {
    const found = images.replace(id, by, file);
    setProblems(found);
    return found.length === 0;
  };
  return { images, problems, maxVideoSize, pick, replaceImage, video: slotFor(target, cover) };
}

export type MediaState = ReturnType<typeof useMedia>;
