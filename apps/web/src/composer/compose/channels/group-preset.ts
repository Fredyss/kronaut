import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { savedTextsQuery } from '../../../content/saved-texts/saved-texts.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { type PresetSettings, presetSettings } from '../../../records/groups/preset-settings.ts';
import { type Group, groupsKey } from '../../../records/groups/queries.ts';
import { type Doc, docText, isBlank, toDoc } from '../../../records/posts/doc.ts';
import { boardOptions } from '../content/pinterest.ts';
import type { ContentsState } from '../content/use-contents.ts';

export type StarterNote =
  | { readonly kind: 'ask'; readonly group: Group; readonly doc: Doc }
  | { readonly kind: 'failed'; readonly group: Group }
  | { readonly kind: 'filled'; readonly group: Group };

function usablePreset(group: Group, channel: Channel): PresetSettings {
  const { boardId, ...others } = presetSettings(group, channel.id);
  const offered = boardOptions(channel).some((option) => option.value === boardId);
  return offered ? { ...others, boardId } : others;
}

const starterKey = ({ id, savedTextId }: Group) => `${id} ${savedTextId}`;

interface PresetForm {
  readonly fresh: boolean;
  readonly list: readonly Channel[];
  readonly content: ContentsState;
  readonly pending: boolean;
}

export function useGroupPreset(workspaceId: string, form: PresetForm) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [note, setNote] = useState<StarterNote | null>(null);
  const kept = useRef(new Set<string>());
  const { fresh, list, content, pending } = form;
  const current = useRef({ doc: content.contents.base.doc, pending });
  current.current = { doc: content.contents.base.doc, pending };

  const fill = (group: Group, doc: Doc) => {
    current.current.doc = doc;
    setNote({ kind: 'filled', group });
    content.replaceText(doc);
  };
  const offer = (group: Group, doc: Doc) => {
    const { doc: written, pending: saving } = current.current;
    if (docText(written) === docText(doc)) return;
    if (isBlank(written) && !saving) return fill(group, doc);
    if (kept.current.has(starterKey(group))) return;
    setNote({ kind: 'ask', group, doc });
  };
  const start = async (group: Group) => {
    try {
      const texts = await queryClient.fetchQuery(savedTextsQuery(client, workspaceId));
      const text = texts.find(({ id }) => id === group.savedTextId);
      if (text !== undefined) return offer(group, toDoc(text.doc));
      await queryClient.invalidateQueries({ queryKey: groupsKey(workspaceId) });
    } catch {
      setNote({ kind: 'failed', group });
    }
  };

  return {
    note,
    pick(group: Group, ids: readonly string[]) {
      if (!fresh) return;
      for (const channel of list.filter(({ id }) => ids.includes(id))) {
        content.presetSettings(channel, usablePreset(group, channel));
      }
      if (group.savedTextId !== null) void start(group);
    },
    byHand: content.dropPresets,
    replace(group: Group, doc: Doc) {
      content.select(null);
      fill(group, doc);
    },
    keep(group: Group) {
      kept.current.add(starterKey(group));
      setNote(null);
    },
    retry(group: Group) {
      setNote(null);
      void start(group);
    },
  };
}

export type GroupPreset = ReturnType<typeof useGroupPreset>;
