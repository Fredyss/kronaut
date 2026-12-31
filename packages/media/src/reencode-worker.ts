import { parentPort, workerData } from 'node:worker_threads';
import sharp, { type Sharp } from 'sharp';
import {
  MEDIA_IMAGE_MAX_PIXELS,
  type ReencodeFormat,
  type ReencodeJob,
  type ReencodeReply,
} from './reencode-protocol.ts';

const PIXEL_LIMIT_RE = /exceeds pixel limit/i;

// The later ones are for an image that a new encoding makes larger than it may be.
const QUALITIES = [90, 75, 50] as const;
const SAME_PALETTE = { palette: true, quality: 100, dither: 0 } as const;
const FILTERED = { adaptiveFiltering: true } as const;

async function* encodings(pipeline: Sharp, format: ReencodeFormat): AsyncGenerator<Sharp> {
  if (format === 'png') {
    yield pipeline.clone().png();
    const { isPalette } = await pipeline.metadata();
    yield pipeline.clone().png(isPalette ? SAME_PALETTE : FILTERED);
    return;
  }
  for (const quality of QUALITIES) {
    yield format === 'jpeg'
      ? pipeline.clone().jpeg({ quality })
      : pipeline.clone().webp({ quality });
  }
}

async function run(job: ReencodeJob): Promise<ReencodeReply> {
  try {
    const pipeline = sharp(job.bytes, {
      limitInputPixels: MEDIA_IMAGE_MAX_PIXELS,
      failOn: 'error',
      animated: job.format === 'webp',
    })
      .rotate()
      .toColorspace('srgb');
    for await (const encoding of encodings(pipeline, job.format)) {
      const { data, info } = await encoding.toBuffer({ resolveWithObject: true });
      if (data.byteLength > job.maxBytes) continue;
      return {
        ok: true,
        bytes: new Uint8Array(data),
        width: info.width,
        height: info.pageHeight ?? info.height,
      };
    }
    return { ok: false, kind: 'too_large', message: `no encoding fits ${job.maxBytes} bytes` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      kind: PIXEL_LIMIT_RE.test(message) ? 'too_many_pixels' : 'undecodable',
      message,
    };
  }
}

if (parentPort === null) throw new Error('reencode-worker must run in a worker thread');
const reply = await run(workerData as ReencodeJob);
parentPort.postMessage(reply, reply.ok ? [reply.bytes.buffer] : []);
