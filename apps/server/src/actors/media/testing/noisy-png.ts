import { randomBytes } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { bytes, PNG_SIGNATURE, pngChunk } from '../testing.ts';

interface NoisyPng {
  readonly width: number;
  readonly height: number;
  readonly bits: 2 | 8;
  readonly kind: 'gray' | 'palette';
}

function be32(value: number): Uint8Array {
  const out = Buffer.alloc(4);
  out.writeUInt32BE(value);
  return out;
}

export function noisyPng({ width, height, bits, kind }: NoisyPng): Uint8Array {
  const row = (width * bits) / 8 + 1;
  const lines = randomBytes(row * height);
  for (let y = 0; y < height; y++) lines[y * row] = 0;
  const colorType = kind === 'palette' ? 3 : 0;
  return bytes(
    PNG_SIGNATURE,
    pngChunk('IHDR', bytes(be32(width), be32(height), [bits, colorType, 0, 0, 0])),
    ...(kind === 'palette' ? [pngChunk('PLTE', randomBytes(768))] : []),
    pngChunk('IDAT', deflateSync(lines, { level: 1 })),
    pngChunk('IEND'),
  );
}
