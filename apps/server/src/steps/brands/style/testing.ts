import { deflateSync } from 'node:zlib';
import { bytes, PNG_SIGNATURE, pngChunk, pngIhdr } from '../../../actors/media/testing.ts';

export const COLOURS = { main: '#1743FF', accent: '#ffd60a', light: '#ffffff', dark: '#0a0f24' };
export const TONE = { description: '', use: [], avoid: [], samples: [] };

// A PNG in one colour.
export function picture(colour: string, width = 300, height = 80): Uint8Array {
  const pixel = Buffer.from(colour.slice(1), 'hex');
  const row = Buffer.concat([Buffer.of(0), ...Array.from({ length: width }, () => pixel)]);
  const rows = Buffer.concat(Array.from({ length: height }, () => row));
  return bytes(
    PNG_SIGNATURE,
    pngIhdr(width, height),
    pngChunk('IDAT', deflateSync(rows)),
    pngChunk('IEND', new Uint8Array()),
  );
}

export function styleBody(logoId: string | null, change: object = {}) {
  return {
    expectedVersion: 0,
    colours: COLOURS,
    headingFont: 'geist',
    textFont: 'inter',
    logos: { onLight: null, onDark: logoId },
    layouts: ['headline', 'photo'],
    tone: TONE,
    ...change,
  };
}
