import { type Client, mediaMarkAi } from '@kronaut/sdk';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { sleep, type Waiting, withRetry } from '../../../base/api/retry.ts';
import { sendKeyed, type WriteKey, writeKey } from '../../../base/api/write-key.ts';
import { gone } from '../../../records/media/original.ts';
import { refreshMedia } from '../../../records/media/refresh-media.ts';
import type { MediaAsset } from '../../../records/posts/post-media.ts';
import { type RejectedReason, uploadVideo, type VideoAsset } from './video-upload.ts';

export type VideoPhase =
  | { readonly kind: 'uploading'; readonly sent: number; readonly total: number }
  | { readonly kind: 'processing' }
  | { readonly kind: 'ready'; readonly asset: VideoAsset }
  | { readonly kind: 'rejected'; readonly reason: RejectedReason }
  | { readonly kind: 'error' };

export interface VideoEntry {
  readonly file: File | null;
  readonly url: string | null;
  readonly poster: string | null;
  readonly aiGenerated: boolean;
  readonly aiFailed: boolean;
  readonly phase: VideoPhase;
  readonly replaces: string | null;
}

export type VideoRegistry = ReadonlyMap<string, VideoEntry>;

interface Slot {
  readonly controller: AbortController;
  readonly url: string;
  ai: boolean;
  mediaId: string | null;
  marking: string | null;
  marked: string | null;
}

type Patch = (id: string, change: (entry: VideoEntry) => VideoEntry) => void;

interface Uploads {
  readonly client: Client;
  readonly workspaceId: string;
  readonly slots: Map<string, Slot>;
  readonly patch: Patch;
  onStored(): void;
}

function withPhase(phase: VideoPhase) {
  return (entry: VideoEntry): VideoEntry => ({ ...entry, phase });
}

export function sendMark(
  api: Waiting & { readonly client: Client; readonly workspaceId: string },
  mediaId: string,
  signal: AbortSignal,
  key: WriteKey,
) {
  const request = { path: { workspaceId: api.workspaceId, mediaId } };
  return sendKeyed(key, request, (keyed) =>
    withRetry(api, signal, () => mediaMarkAi({ client: api.client, ...keyed, signal })),
  );
}

function markAi(u: Uploads, id: string, slot: Slot) {
  const { mediaId } = slot;
  if (!slot.ai || mediaId === null || slot.marking === mediaId) return;
  slot.marking = mediaId;
  u.patch(id, (entry) => ({ ...entry, aiFailed: false }));
  const { signal } = slot.controller;
  const api = { client: u.client, workspaceId: u.workspaceId, wait: sleep };
  sendMark(api, mediaId, signal, writeKey('replace')).then(
    ({ data }) => {
      slot.marked = data.id;
      u.patch(id, (entry) =>
        entry.phase.kind === 'ready' && entry.phase.asset.id === data.id
          ? withPhase({ kind: 'ready', asset: data })(entry)
          : entry,
      );
    },
    () => {
      slot.marking = null;
      if (!signal.aborted) u.patch(id, (entry) => ({ ...entry, aiFailed: true }));
    },
  );
}

function start(u: Uploads, id: string, file: File, slot: Slot) {
  u.slots.set(id, slot);
  const { signal } = slot.controller;
  const adopt = (asset: VideoAsset) => {
    slot.mediaId = asset.id;
    if (asset.aiGenerated) slot.marking = asset.id;
    markAi(u, id, slot);
  };
  uploadVideo(
    { client: u.client, workspaceId: u.workspaceId, wait: sleep },
    {
      file,
      signal,
      aiGenerated: () => slot.ai,
      onCreated: adopt,
      onProgress: (sent, total) => u.patch(id, withPhase({ kind: 'uploading', sent, total })),
      onProcessing: () => u.patch(id, withPhase({ kind: 'processing' })),
    },
  ).then(
    (outcome) => {
      if (outcome.kind !== 'ready') {
        u.patch(id, withPhase(outcome));
        return;
      }
      const asset =
        slot.marked === outcome.asset.id ? { ...outcome.asset, aiGenerated: true } : outcome.asset;
      u.patch(id, withPhase({ kind: 'ready', asset }));
      adopt(asset);
      u.onStored();
    },
    () => {
      if (!signal.aborted) u.patch(id, withPhase({ kind: 'error' }));
    },
  );
}

function newSlot(url: string, ai: boolean): Slot {
  return { controller: new AbortController(), url, ai, mediaId: null, marking: null, marked: null };
}

export function readyVideo({ previewUrl: poster, ...asset }: MediaAsset) {
  return { poster, phase: { kind: 'ready', asset } } as const;
}

function refreshed(entries: VideoRegistry, asset: MediaAsset): VideoRegistry {
  const next = [...entries].map(([id, entry]): [string, VideoEntry] => {
    const same = entry.phase.kind === 'ready' && entry.phase.asset.id === asset.id;
    return [id, same ? { ...entry, ...readyVideo(asset) } : entry];
  });
  return new Map(next);
}

export function useVideos(workspaceId: string, inUse: readonly string[], seed?: VideoRegistry) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [entries, setEntries] = useState<VideoRegistry>(seed ?? new Map());
  const [slots] = useState(() => new Map<string, Slot>());
  const patch: Patch = (id, change) =>
    setEntries((current) => {
      const entry = current.get(id);
      return entry === undefined ? current : new Map(current).set(id, change(entry));
    });
  // The same file as before puts a cleared or damaged video back in every post that uses it.
  const onStored = () => refreshMedia(queryClient, workspaceId);
  const u: Uploads = { client, workspaceId, slots, patch, onStored };
  const used = inUse.join(' ');

  useEffect(() => {
    const keep = new Set(used.split(' '));
    const stale = [...slots.keys()].filter((id) => !keep.has(id));
    if (stale.length === 0) return;
    for (const id of stale) {
      const slot = slots.get(id);
      slot?.controller.abort();
      if (slot !== undefined) URL.revokeObjectURL(slot.url);
      slots.delete(id);
    }
    setEntries((current) => new Map([...current].filter(([id]) => keep.has(id))));
  }, [used, slots]);

  useEffect(
    () => () => {
      for (const slot of slots.values()) {
        slot.controller.abort();
        URL.revokeObjectURL(slot.url);
      }
      slots.clear();
    },
    [slots],
  );

  const add = (file: File, instead?: VideoEntry): string => {
    const id = crypto.randomUUID();
    const aiGenerated = instead !== undefined && (instead.aiGenerated || isMarked(instead));
    const slot = newSlot(URL.createObjectURL(file), aiGenerated);
    const phase: VideoPhase = { kind: 'uploading', sent: 0, total: file.size };
    const entry: VideoEntry = {
      file,
      url: slot.url,
      poster: null,
      aiGenerated,
      aiFailed: false,
      phase,
      replaces: instead === undefined ? null : replaceable(instead),
    };
    setEntries((current) => new Map(current).set(id, entry));
    start(u, id, file, slot);
    return id;
  };
  const retry = (id: string) => {
    const entry = entries.get(id);
    const old = slots.get(id);
    if (entry?.file === undefined || entry.file === null || old === undefined) return;
    old.controller.abort();
    patch(id, withPhase({ kind: 'uploading', sent: 0, total: entry.file.size }));
    start(u, id, entry.file, newSlot(old.url, entry.aiGenerated));
  };
  const setAi = (id: string, aiGenerated: boolean) => {
    const slot = slots.get(id);
    if (slot !== undefined) slot.ai = aiGenerated;
    patch(id, (entry) => ({ ...entry, aiGenerated }));
    if (slot !== undefined) markAi(u, id, slot);
  };
  const refresh = (asset: MediaAsset) => setEntries((current) => refreshed(current, asset));
  return { entries, add, retry, setAi, refresh };
}

export type VideosState = ReturnType<typeof useVideos>;

export function goneFile({ phase }: VideoEntry): ReturnType<typeof gone> {
  return phase.kind === 'ready' ? gone(phase.asset.original) : null;
}

// Another file can take the place of a cleared or damaged video, and of an upload for it that failed.
export function replaceable(entry: VideoEntry): string | null {
  if (entry.phase.kind === 'ready') return goneFile(entry) === null ? null : entry.phase.asset.id;
  const failed = entry.phase.kind === 'rejected' || entry.phase.kind === 'error';
  return failed ? entry.replaces : null;
}

export function isMarked(entry: VideoEntry): boolean {
  return entry.phase.kind === 'ready' && entry.phase.asset.aiGenerated;
}
