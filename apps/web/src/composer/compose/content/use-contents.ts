import { type Dispatch, type SetStateAction, useState } from 'react';
import type { Channel } from '../../../records/channels/queries.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import type { OpenedForm } from '../from-post.ts';
import { type FilePatch, useImages } from '../media/use-images.ts';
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

function savedOf({ base, customized }: Contents, channels: readonly Channel[]): Content[] {
  return [base, ...channels.flatMap(({ id }) => customized.get(id) ?? [])];
}

type Edit = (change: (content: Content) => Content) => void;

interface Shown {
  readonly target: ContentKey;
  readonly content: Content;
  readonly saved: readonly Content[];
}

interface ContentsChange {
  readonly edit: Edit;
  readonly setContents: Dispatch<SetStateAction<Contents>>;
  readonly copies: Pick<ReturnType<typeof useSeenBases>, 'replace'>;
}

function useContentMedia(
  { target, content, saved }: Shown,
  { edit, setContents, copies }: ContentsChange,
  videos: VideosState,
) {
  const replace = (id: string, by: string) => {
    copies.replace(id, by);
    setContents((current) => replaceMedia(current, id, by));
  };
  const patchFile = (id: string, patch: FilePatch) =>
    setContents((current) =>
      editImages(current, (image) => (image.id === id ? { ...image, ...patch } : image)),
    );
  const images = useImages({
    images: content.images,
    edit: (change) => edit((c) => ({ ...c, images: change(c.images) })),
    patchFile,
    replace,
  });
  return useMedia({
    channelId: target,
    images,
    video: content.video,
    hasMoment: (id) =>
      saved.some(({ video }) => video?.id === id && video.cover?.kind === 'moment'),
    videos,
    setVideo: (id) => edit((c) => ({ ...c, video: id === null ? null : { id, altText: '' } })),
    editVideo: (patch) =>
      edit((c) => (c.video === null ? c : { ...c, video: { ...c.video, ...patch } })),
    patchFile,
    replaceVideo: replace,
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
  const fits = (channel: Channel) => choiceOf(channel).kind === 'ok';
  const tabs = list.filter(
    (channel) => selected.has(channel.id) && (fits(channel) || contents.customized.has(channel.id)),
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

  const saved = savedOf(contents, tabs.filter(fits));
  const media = useContentMedia({ target, content, saved }, { edit, setContents, copies }, videos);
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
    byHand: (channel: Channel) => channel.manualOnly || seed?.byHand.has(channel.id) === true,
    unusable: list
      .filter(({ id }) => selected.has(id) && keeps(id))
      .filter((channel) => !fits(channel))
      .map(({ id }) => id),
  };
}

export type ContentsState = ReturnType<typeof useContents>;
