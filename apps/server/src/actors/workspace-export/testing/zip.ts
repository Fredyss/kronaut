import { buffer } from 'node:stream/consumers';
import { inflateRawSync } from 'node:zlib';

import type { ExportFiles } from '../files.ts';

const END = 0x06054b50;
const END_BYTES = 22;
const LOCAL_BYTES = 30;
const CENTRAL_BYTES = 46;
const STORED = 0;

export interface ZipContent {
  readonly names: readonly string[];
  readonly all: Buffer;
  bytes(name: string): Buffer;
  rows(table: string): Record<string, unknown>[];
  manifest(): { rows: Record<string, number>; missing: string[] } & Record<string, unknown>;
}

function entries(zip: Buffer): Map<string, Buffer> {
  const end = zip.length - END_BYTES;
  if (zip.readUInt32LE(end) !== END) throw new Error('not a whole zip');
  const found = new Map<string, Buffer>();
  let at = zip.readUInt32LE(end + 16);
  for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString('utf8', at + CENTRAL_BYTES, at + CENTRAL_BYTES + nameLength);
    const start = local + LOCAL_BYTES + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + size);
    found.set(name, method === STORED ? data : inflateRawSync(data));
    at += CENTRAL_BYTES + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return found;
}

export function zipContent(zip: Buffer): ZipContent {
  const found = entries(zip);
  const bytes = (name: string): Buffer => {
    const data = found.get(name);
    if (data === undefined) throw new Error(`the zip has no ${name}`);
    return data;
  };
  return {
    names: [...found.keys()],
    all: Buffer.concat([...found.values()]),
    bytes,
    rows: (table) => JSON.parse(bytes(`data/${table}.json`).toString('utf8')),
    manifest: () => JSON.parse(bytes('manifest.json').toString('utf8')),
  };
}

export async function readZip(files: ExportFiles, exportId: string): Promise<ZipContent> {
  const zip = await files.open(exportId);
  if (zip === null) throw new Error('there is no zip');
  return zipContent(await buffer(zip.stream()));
}
