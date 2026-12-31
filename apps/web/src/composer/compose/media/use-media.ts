import { useState } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import { MAX_VIDEO_BYTES, VIDEO_TYPES } from './media.ts';
import type { ImagesState } from './use-images.ts';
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
}

interface MediaTarget {
  readonly images: ImagesState;
  readonly video: string | null;
  readonly videoAlt: string;
  readonly videos: VideosState;
  readonly setVideo: (id: string | null) => void;
  readonly replaceVideo: (id: string, by: string) => void;
  readonly setVideoAlt: (altText: string) => void;
}

const isVideo = (file: File) => file.type.startsWith('video/');

function slotFor({
  video,
  videoAlt,
  videos,
  setVideo,
  setVideoAlt,
}: MediaTarget): VideoSlot | null {
  const entry = video === null ? undefined : videos.entries.get(video);
  if (video === null || entry === undefined) return null;
  return {
    id: video,
    entry,
    remove: () => setVideo(null),
    setAi: (aiGenerated) => videos.setAi(video, aiGenerated),
    altText: videoAlt,
    setAlt: setVideoAlt,
    retry: () => videos.retry(video),
  };
}

export function useMedia(target: MediaTarget) {
  const { images, video, videos, setVideo, replaceVideo } = target;
  const { locale } = useLocale();
  const [problems, setProblems] = useState<readonly string[]>([]);
  const maxVideoSize = formatMegabytes(MAX_VIDEO_BYTES, locale);

  const current = video === null ? undefined : videos.entries.get(video);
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
    else replaceVideo(video, added);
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
  return { images, problems, maxVideoSize, pick, replaceImage, video: slotFor(target) };
}

export type MediaState = ReturnType<typeof useMedia>;
