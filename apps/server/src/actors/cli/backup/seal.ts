import type { FileHandle } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { Encrypter } from 'age-encryption';
import { ConfigError } from '../../../base/config/env.ts';

const X25519_RECIPIENT = /^age1[02-9ac-hj-np-z]{58}$/;

export function backupEncrypter(recipient: string): Encrypter {
  const fail = new ConfigError(
    'KRONAUT_BACKUP_RECIPIENT',
    'must be an age X25519 recipient (age1…)',
  );
  if (!X25519_RECIPIENT.test(recipient)) throw fail;
  const encrypter = new Encrypter();
  try {
    encrypter.addRecipient(recipient);
  } catch {
    throw fail;
  }
  return encrypter;
}

type Watch = (sealed: Uint8Array) => void;

export async function sealInto(
  handle: FileHandle,
  encrypter: Encrypter,
  plain: AsyncIterable<Uint8Array>,
  watch: Watch = () => undefined,
): Promise<void> {
  const sealed = await encrypter.encrypt(ReadableStream.from(plain));
  await pipeline(
    Readable.fromWeb(sealed as WebReadableStream<Uint8Array>),
    async function* (chunks: AsyncIterable<Uint8Array>) {
      for await (const chunk of chunks) {
        watch(chunk);
        yield chunk;
      }
    },
    handle.createWriteStream({ flush: true }),
  );
}
