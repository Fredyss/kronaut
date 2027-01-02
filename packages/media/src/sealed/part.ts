import { createCipheriv, createDecipheriv, hkdfSync } from 'node:crypto';
import { type Header, TAG_BYTES } from './layout.ts';

const CIPHER = 'aes-256-gcm';
const KEY_BYTES = 32;
const NONCE_BYTES = 12;

// The file itself is wrong: cut short, changed, another one than its name says, or under a key that is lost for good.
export class SealedFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SealedFileError';
  }
}

// A key for one file only. The name says what the file is, so one that lies in the place of another doesn't open.
export function fileKeyOf(mediaKey: Uint8Array, { salt }: Header, name: string): Buffer {
  return Buffer.from(hkdfSync('sha256', mediaKey, salt, `kronaut/media-file/v1${name}`, KEY_BYTES));
}

export interface PartPlace {
  readonly number: number;
  readonly last: boolean;
}

// No nonce repeats under one key, because the key is new for each file and each part has its own number.
function nonceOf({ number, last }: PartPlace): Buffer {
  const nonce = Buffer.alloc(NONCE_BYTES);
  nonce.writeUIntBE(number, NONCE_BYTES - 7, 6);
  nonce.writeUInt8(last ? 1 : 0, NONCE_BYTES - 1);
  return nonce;
}

export function sealPart(key: Buffer, header: Header, place: PartPlace, plain: Uint8Array): Buffer {
  const cipher = createCipheriv(CIPHER, key, nonceOf(place), { authTagLength: TAG_BYTES });
  cipher.setAAD(header.bytes);
  return Buffer.concat([cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
}

export function openPart(
  key: Buffer,
  header: Header,
  place: PartPlace,
  sealed: Uint8Array,
): Buffer {
  const end = sealed.byteLength - TAG_BYTES;
  if (end < 0) throw new SealedFileError('a part of the media file is cut short');
  const decipher = createDecipheriv(CIPHER, key, nonceOf(place), { authTagLength: TAG_BYTES });
  decipher.setAAD(header.bytes);
  decipher.setAuthTag(sealed.subarray(end));
  const plain = decipher.update(sealed.subarray(0, end));
  try {
    return Buffer.concat([plain, decipher.final()]);
  } catch {
    throw new SealedFileError('a part of the media file was changed');
  }
}
