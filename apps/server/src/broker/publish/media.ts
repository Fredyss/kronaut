import type { CoverRef } from '@kronaut/core';
import { type MediaStore, readObject } from '@kronaut/media';

export class MediaChanged extends Error {}

export class NoFile extends Error {}

export interface MediaRoom {
  // Waits until the bytes fit beside those of the other runs.
  take(bytes: number, signal: AbortSignal): Promise<() => void>;
}

interface Waiting {
  readonly bytes: number;
  readonly start: () => void;
}

export function createMediaRoom(limitBytes: number): MediaRoom {
  let used = 0;
  let waiting: Waiting[] = [];

  function admit(): void {
    // In order, so that a large video isn't passed by small ones for ever.
    while (waiting[0] !== undefined && used + waiting[0].bytes <= limitBytes) {
      const [next, ...rest] = waiting;
      waiting = rest;
      used += next.bytes;
      next.start();
    }
  }

  return {
    async take(wanted, signal) {
      signal.throwIfAborted();
      const bytes = Math.min(wanted, limitBytes);
      await new Promise<void>((resolve, reject) => {
        const leave = (): void => {
          waiting = waiting.filter((one) => one !== entry);
          reject(signal.reason);
          admit();
        };
        const entry: Waiting = {
          bytes,
          start: () => {
            signal.removeEventListener('abort', leave);
            resolve();
          },
        };
        signal.addEventListener('abort', leave, { once: true });
        waiting.push(entry);
        admit();
      });
      let held = true;
      return () => {
        if (!held) return;
        held = false;
        used -= bytes;
        admit();
      };
    },
  };
}

export interface MediaFiles {
  readonly store: MediaStore;
  readonly room: MediaRoom;
  readonly mediaOrigin: string;
}

// No file is used without this check, so what goes out is what the frozen content names.
export async function readChecked(
  store: MediaStore,
  key: string,
  media: Pick<CoverRef, 'bytes' | 'sha256'>,
): Promise<Uint8Array> {
  const row = { sha256: Buffer.from(media.sha256, 'hex'), bytes: media.bytes };
  return await readObject(store, key, row).catch((cause: unknown) => {
    throw new NoFile('the file of this media asset is missing or damaged', { cause });
  });
}

// The app signs the link, because the signing key isn't here. It may only lead to this very file.
export function linkFor(origin: string, key: string, link: string): string {
  if (!URL.canParse(link)) throw new MediaChanged();
  const url = new URL(link);
  const plain = url.username === '' && url.password === '' && url.hash === '';
  if (url.origin !== origin || url.pathname !== `/m/${key}` || !plain) throw new MediaChanged();
  return link;
}
