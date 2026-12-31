import { type Dispatch, type SetStateAction, useState } from 'react';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import type { OpenedForm } from '../from-post.ts';
import { useImages } from '../media/use-images.ts';
import { useMedia } from '../media/use-media.ts';
import { useReadAgain } from '../media/use-read-again.ts';
import { useVideos, type VideosState } from '../media/use-video.ts';
import { choiceFor, type MediaFacts } from './choice.ts';
import {
  allContents,
  type Content,
  type ContentKey,
  type Contents,
  contentOf,
  customize,
  editContent,
  editImages,
  effective,
  type PickedImage,
  replaceMedia,
  reset,
  startingWith,
} from './contents.ts';
import { useSeenBases } from './copies/copies.ts';
import { itemSupport, itemsState, postTypeFor } from './items.ts';
import { useSettings } from './use-settings.ts';
import { useSignatures } from './use-signatures.ts';

function videoIds(contents: Contents): string[] {
  const all = allContents(contents);
  return [...new Set(all.flatMap((content) => (content.video === null ? [] : [content.video.id])))];
}

type Edit = (change: (content: Content) => Content) => void;

interface ContentsChange {
  readonly edit: Edit;
  readonly setContents: Dispatch<SetStateAction<Contents>>;
  readonly replaceSeen: (id: string, by: string) => void;
}

function useContentMedia(
  content: Content,
  { edit, setContents, replaceSeen }: ContentsChange,
  videos: VideosState,
) {
  const replace = (id: string, by: string) => {
    replaceSeen(id, by);
    setContents((current) => replaceMedia(current, id, by));
  };
  const images = useImages({
    images: content.images,
    edit: (change) => edit((c) => ({ ...c, images: change(c.images) })),
    patchFile: (id, patch) =>
      setContents((current) =>
        editImages(current, (image) => (image.id === id ? { ...image, ...patch } : image)),
      ),
    replace,
  });
  return useMedia({
    images,
    video: content.video?.id ?? null,
    videoAlt: content.video?.altText ?? '',
    videos,
    setVideo: (id) => edit((c) => ({ ...c, video: id === null ? null : { id, altText: '' } })),
    replaceVideo: replace,
    setVideoAlt: (altText) =>
      edit((c) => (c.video === null ? c : { ...c, video: { ...c.video, altText } })),
  });
}

interface ContentsStart {
  readonly opened?: OpenedForm | undefined;
  readonly image?: PickedImage | undefined;
}

export function useContents(
  workspaceId: string,
  list: readonly Channel[],
  selected: ReadonlySet<string>,
  { opened: seed, image }: ContentsStart = {},
) {
  const [contents, setContents] = useState<Contents>(() => seed?.contents ?? startingWith(image));
  const [active, setActive] = useState<ContentKey>(null);
  const [revision, setRevision] = useState(0);
  const videos = useVideos(workspaceId, videoIds(contents), seed?.videos);
  const mediaFor = (channelId: string): MediaFacts => {
    const content = effective(contents, channelId);
    return { images: content.images.map((image) => image.facts), video: content.video !== null };
  };
  const choiceOf = (channel: Channel) => choiceFor(channel, mediaFor(channel.id));
  const tabs = list.filter(
    (channel) =>
      selected.has(channel.id) &&
      (choiceOf(channel).kind === 'ok' || contents.customized.has(channel.id)),
  );
  const signatures = useSignatures(seed);
  const settings = useSettings(seed);
  const stored = seed?.stored;
  const keeps = (id: string) => contents.customized.has(id) || stored?.has(id) === true;
  const shown = active !== null && tabs.some((channel) => channel.id === active) ? active : null;
  if (shown !== active) setActive(shown);
  const target = shown !== null && contents.customized.has(shown) ? shown : null;
  const content = contentOf(contents, target) ?? contents.base;
  const copies = useSeenBases(contents);
  const edit: Edit = (change) => {
    if (target !== null) copies.see(target);
    setContents((current) => editContent(current, target, change));
  };

  const change = { edit, setContents, replaceSeen: copies.replace };
  const media = useContentMedia(content, change, videos);
  const scope = list.filter((channel) =>
    target === null ? selected.has(channel.id) : channel.id === target,
  );
  const support = itemSupport(scope.map((channel) => postTypeFor(channel, mediaFor(channel.id))));

  return {
    contents,
    ...signatures,
    ...settings,
    tabs,
    active: shown,
    select: setActive,
    editing: shown === null || target !== null,
    doc: content.doc,
    setDoc: (doc: Doc) => edit((c) => ({ ...c, doc })),
    revision,
    replaceText: (doc: Doc) => {
      setContents((current) => editContent(current, null, (c) => ({ ...c, doc })));
      setRevision((current) => current + 1);
    },
    customize: (channelId: string) => {
      copies.see(channelId);
      setContents((current) => customize(current, channelId));
    },
    reset: (channelId: string) => setContents((current) => reset(current, channelId)),
    media,
    readAgain: useReadAgain(workspaceId, { contents, setContents, videos }),
    behind: tabs.filter(copies.behind),
    items: itemsState(content, edit, support),
    videos: videos.entries,
    mediaFor,
    choiceOf,
    unusable: list
      .filter(({ id }) => selected.has(id) && keeps(id))
      .filter((channel) => choiceOf(channel).kind !== 'ok')
      .map(({ id }) => id),
  };
}

export type ContentsState = ReturnType<typeof useContents>;
