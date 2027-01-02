// No file that Kronaut stores begins with these bytes: images are encoded anew and videos are converted.
export const MAGIC = Buffer.from([0x89, 0x4b, 0x52, 0x4f, 0x4e, 0x41, 0x55, 0x54]);
const FORMAT = 1;
export const SALT_BYTES = 32;
export const HEADER_BYTES = MAGIC.byteLength + 4 + 4 + SALT_BYTES;
export const PART_BYTES = 64 * 1024;
export const TAG_BYTES = 16;
export const SEALED_PART_BYTES = PART_BYTES + TAG_BYTES;

export interface Header {
  readonly version: number;
  readonly salt: Buffer;
  // The bytes themselves, because every part is bound to them.
  readonly bytes: Buffer;
}

export function headerOf(version: number, salt: Buffer): Header {
  const bytes = Buffer.alloc(HEADER_BYTES);
  MAGIC.copy(bytes);
  bytes.writeUInt32BE(FORMAT, MAGIC.byteLength);
  bytes.writeUInt32BE(version, MAGIC.byteLength + 4);
  salt.copy(bytes, HEADER_BYTES - SALT_BYTES);
  return { version, salt, bytes };
}

export type Kind = 'plain' | 'sealed' | 'unknown';

// What the first bytes of a file say. A sealed file of a format that this version doesn't know is 'unknown'.
export function kindOf(start: Buffer): Kind {
  if (!start.subarray(0, MAGIC.byteLength).equals(MAGIC)) return 'plain';
  if (start.byteLength < HEADER_BYTES) return 'unknown';
  return start.readUInt32BE(MAGIC.byteLength) === FORMAT ? 'sealed' : 'unknown';
}

export function readHeader(start: Buffer): Header {
  const bytes = Buffer.from(start.subarray(0, HEADER_BYTES));
  return {
    version: bytes.readUInt32BE(MAGIC.byteLength + 4),
    salt: bytes.subarray(HEADER_BYTES - SALT_BYTES),
    bytes,
  };
}
