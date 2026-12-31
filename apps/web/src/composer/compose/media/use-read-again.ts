import { useQueryClient } from '@tanstack/react-query';
import type { Dispatch, SetStateAction } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { type MediaAsset, mediaQuery } from '../../../records/posts/post-media.ts';
import { allContents, type Contents, editImages, type PickedImage } from '../content/contents.ts';
import { filesOf } from '../submit/draft-body.ts';
import type { VideoRegistry, VideosState } from './use-video.ts';

interface FormMedia {
  readonly contents: Contents;
  readonly setContents: Dispatch<SetStateAction<Contents>>;
  readonly videos: VideosState;
}

function storedIds(contents: Contents, videos: VideoRegistry): string[] {
  const images = allContents(contents).flatMap(filesOf);
  const stored = images.filter((image) => image.file === null).map((image) => image.id);
  const ready = [...videos.values()].flatMap(({ phase }) =>
    phase.kind === 'ready' ? [phase.asset.id] : [],
  );
  return [...new Set([...stored, ...ready])];
}

function withNote(image: PickedImage, assets: readonly MediaAsset[]): PickedImage {
  const asset = assets.find(({ id }) => id === image.id);
  if (asset === undefined) return image;
  const damaged = asset.original === 'damaged';
  return image.damaged === damaged ? image : { ...image, damaged, thumb: asset.previewUrl };
}

// The server reads the files again when it refuses a post, so the notes in the open form can be old. Only they change:
// what the person typed and picked stays.
export function useReadAgain(workspaceId: string, { contents, setContents, videos }: FormMedia) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  return async (): Promise<void> => {
    const ids = storedIds(contents, videos.entries);
    if (ids.length === 0) return;
    const query = { ...mediaQuery(client, workspaceId, ids), staleTime: 0 };
    // A read that still runs can be older than this refusal, and `fetchQuery` would take its answer.
    await queryClient.cancelQueries({ queryKey: query.queryKey });
    const assets = await queryClient.fetchQuery(query).catch(() => []);
    setContents((current) => editImages(current, (image) => withNote(image, assets)));
    for (const asset of assets) videos.refresh(asset);
  };
}
