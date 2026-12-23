import { parentPort, workerData } from 'node:worker_threads';
import sharp from 'sharp';
import type { LogoReply } from './protocol.ts';

const PIXEL_LIMIT = 25_000_000;
const MAX_SIDE = 1200;
const MIN_SIDE = 8;
const MAX_RATIO = 20;
const PIXEL_LIMIT_RE = /exceeds pixel limit/i;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// sharp would also open an SVG, so the first bytes decide before it sees the file.
function isPngOrWebp(bytes: Uint8Array): boolean {
  if (PNG.every((value, index) => bytes[index] === value)) return true;
  const text = Buffer.from(bytes.subarray(0, 12)).toString('latin1');
  return text.startsWith('RIFF') && text.endsWith('WEBP');
}

function isTooNarrow(width: number, height: number): boolean {
  const short = Math.min(width, height);
  return short < MIN_SIDE || Math.max(width, height) > short * MAX_RATIO;
}

async function run(bytes: Uint8Array): Promise<LogoReply> {
  if (!isPngOrWebp(bytes)) return { ok: false, kind: 'unsupported' };
  try {
    const upright = await sharp(bytes, { limitInputPixels: PIXEL_LIMIT, failOn: 'error' })
      .rotate()
      .toColorspace('srgb')
      .ensureAlpha()
      .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .png()
      .toBuffer({ resolveWithObject: true });
    const { channels } = await sharp(upright.data).stats();
    if (channels[3]?.max === 0) return { ok: false, kind: 'empty' };
    if (isTooNarrow(upright.info.width, upright.info.height)) {
      return { ok: false, kind: 'too_narrow' };
    }
    const trimmed = await sharp(upright.data)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
      .png()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = trimmed.info;
    if (isTooNarrow(width, height)) return { ok: false, kind: 'too_narrow' };
    return { ok: true, bytes: new Uint8Array(trimmed.data), width, height };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    return { ok: false, kind: PIXEL_LIMIT_RE.test(message) ? 'too_many_pixels' : 'undecodable' };
  }
}

if (parentPort === null) throw new Error('the logo worker must run in a worker thread');
const reply = await run(workerData as Uint8Array);
parentPort.postMessage(reply, reply.ok ? [reply.bytes.buffer] : []);
