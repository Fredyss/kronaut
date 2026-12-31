import { appendSignature, toPlainText } from '@kronaut/compose/text';
import { minutesText } from '../../../base/locale/minutes.ts';
import { videoCoverUse } from '../../../base/ui/video-cover.tsx';
import { m as composeText } from '../../../i18n/compose.ts';
import { goneNote } from '../../../records/media/original.ts';
import { type CoverChannels, pictureOf } from '../media/cover/cover-field.tsx';
import type { PreviewTarget } from '../preview/preview.tsx';
import type { PreviewReply } from '../preview/replies.tsx';
import { effective } from './contents.ts';
import { type ItemDoc, itemDocs, postTypeFor, takesItem } from './items.ts';
import type { LimitTarget } from './text-limits.tsx';
import type { ContentsState } from './use-contents.ts';

function videoOf(state: ContentsState, channelId: string) {
  const { video } = effective(state.contents, channelId);
  return video === null ? undefined : state.videos.get(video.id);
}

function noteOf(entry: ReturnType<typeof videoOf>): string | null {
  return entry?.phase.kind === 'ready' ? goneNote(entry.phase.asset.original) : null;
}

export function limitTargets(state: ContentsState): LimitTarget[] {
  const { contents, tabs, active } = state;
  return tabs.map((channel) => {
    const content = effective(contents, channel.id);
    const phase = videoOf(state, channel.id)?.phase;
    return {
      channel,
      doc: appendSignature(content.doc, state.signatureOf(channel)),
      media: state.mediaFor(channel.id),
      video: phase?.kind === 'ready' ? phase.asset : null,
      cover: content.video?.cover?.kind === 'image' ? content.video.cover.image.facts : null,
      shown: active === null ? !contents.customized.has(channel.id) : channel.id === active,
      items: itemDocs(content),
    };
  });
}

function useOf(state: ContentsState, { channel, media }: LimitTarget) {
  return videoCoverUse(postTypeFor(channel, media), state.byHand(channel));
}

export function coverChannels(state: ContentsState, targets: readonly LimitTarget[]) {
  const shown = targets.filter(
    (target) => target.shown && postTypeFor(target.channel, target.media),
  );
  const setBy = (who: keyof CoverChannels) =>
    shown.filter((target) => useOf(state, target).setBy === who).map(({ channel }) => channel);
  return { kronaut: setBy('kronaut'), person: setBy('person'), nobody: setBy('nobody') };
}

function toReply({ item, doc, delayMinutes }: ItemDoc, locale: string): PreviewReply {
  const label =
    item.kind === 'comment'
      ? composeText.compose_comment_label()
      : composeText.compose_reply_label({ position: item.position });
  const delay =
    delayMinutes === null
      ? null
      : composeText.compose_delay_after({ time: minutesText(locale, delayMinutes) });
  return { label, text: toPlainText(doc), delay };
}

export function previewTargets(state: ContentsState, locale: string): PreviewTarget[] {
  return limitTargets(state).flatMap((target) => {
    const { channel, doc, media, shown, items: all } = target;
    const choice = state.choiceOf(channel);
    if (!shown || choice.kind !== 'ok') return [];
    const { images, video: picked } = effective(state.contents, channel.id);
    const cover = picked?.cover
      ? { picture: pictureOf(picked.cover), use: useOf(state, target) }
      : null;
    const entry = videoOf(state, channel.id);
    const video = entry?.url ?? null;
    const poster = entry?.poster ?? null;
    const postType = postTypeFor(channel, media);
    const replies = all
      .filter(({ item }) => postType !== undefined && takesItem(postType, item))
      .map((entry) => toReply(entry, locale));
    return [
      {
        ...{ channel, doc, images, video, poster, cover, replies },
        videoNote: noteOf(entry),
        publishType: choice.publishType,
      },
    ];
  });
}
