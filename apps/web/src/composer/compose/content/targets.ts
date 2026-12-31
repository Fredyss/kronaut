import { appendSignature, toPlainText } from '@kronaut/compose/text';
import { minutesText } from '../../../base/locale/minutes.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import { goneNote } from '../../../records/media/original.ts';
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
      shown: active === null ? !contents.customized.has(channel.id) : channel.id === active,
      items: itemDocs(content),
    };
  });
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
  return limitTargets(state).flatMap(({ channel, doc, media, shown, items: all }) => {
    const choice = state.choiceOf(channel);
    if (!shown || choice.kind !== 'ok') return [];
    const { images } = effective(state.contents, channel.id);
    const entry = videoOf(state, channel.id);
    const video = entry?.url ?? null;
    const poster = entry?.poster ?? null;
    const postType = postTypeFor(channel, media);
    const replies = all
      .filter(({ item }) => postType !== undefined && takesItem(postType, item))
      .map((entry) => toReply(entry, locale));
    return [
      {
        ...{ channel, doc, images, video, poster, replies },
        videoNote: noteOf(entry),
        publishType: choice.publishType,
      },
    ];
  });
}
