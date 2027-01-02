import { HEADER_BYTES, kindOf, readHeader } from './layout.ts';

const MARK = new RegExp(`^[0-9a-f]{${2 * HEADER_BYTES}}$`);

// Tells one encrypting of a file from another by its first bytes, without any key. Undefined for a plain file.
export function sealMark(start: Buffer): string | undefined {
  return kindOf(start) === 'sealed' ? readHeader(start).bytes.toString('hex') : undefined;
}

export function isSealMark(value: string): boolean {
  return MARK.test(value) && kindOf(Buffer.from(value, 'hex')) === 'sealed';
}

// The version of the media key that the file is under.
export function markVersion(mark: string): number {
  return readHeader(Buffer.from(mark, 'hex')).version;
}
