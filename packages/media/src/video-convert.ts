import sharp from 'sharp';
import { masterArgs } from './video-args.ts';
import type { VideoProbe } from './video-probe.ts';
import {
  runTool,
  VIDEO_TOOL_THREADS,
  VIDEO_TOOL_TIMEOUT_MS,
  VideoToolError,
  type VideoToolOptions,
} from './video-run.ts';

export const POSTER_MAX_SIDE = 768;
const STILL_TIMEOUT_MS = 20_000;
const ONE_FRAME = ['-frames:v', '1'] as const;

export async function convertVideo(
  input: string,
  output: string,
  probe: VideoProbe,
  options: VideoToolOptions = {},
): Promise<void> {
  await runTool(
    options.ffmpeg ?? 'ffmpeg',
    masterArgs(input, output, probe, options.threads ?? VIDEO_TOOL_THREADS),
    options.timeoutMs ?? VIDEO_TOOL_TIMEOUT_MS,
  );
}

export async function extractPoster(
  master: string,
  durationMs: number,
  options: VideoToolOptions = {},
): Promise<Uint8Array> {
  const seconds = Math.min(1, durationMs / 2000).toFixed(3);
  const frame = await runTool(
    options.ffmpeg ?? 'ffmpeg',
    [
      ...['-hide_banner', '-nostdin', '-ss', seconds, '-i', master],
      ...['-frames:v', '1', '-c:v', 'mjpeg', '-q:v', '3', '-f', 'image2pipe', '-'],
    ],
    options.timeoutMs ?? VIDEO_TOOL_TIMEOUT_MS,
  );
  if (frame.byteLength === 0) throw new VideoToolError('failed', 'ffmpeg produced no poster frame');
  const poster = await sharp(frame)
    .resize(POSTER_MAX_SIDE, POSTER_MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  return new Uint8Array(poster);
}

// Where to look when nothing is left at the moment asked for: the last frame, or one near the end of a video
// whose sound goes on without a picture.
const FROM_THE_END = [
  { from: '-0.2', frames: [] },
  { from: '-2', frames: ONE_FRAME },
  { from: '-20', frames: ONE_FRAME },
] as const;

const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

// The image's own ffmpeg writes no other picture format, and JPEG expects BT.601 colours.
const AS_JPEG = [
  ...['-vf', 'scale=out_color_matrix=bt601:out_range=full'],
  ...['-c:v', 'mjpeg', '-q:v', '2', '-f', 'image2pipe', '-'],
] as const;

async function lastPicture(run: Promise<Buffer>): Promise<Buffer | VideoToolError> {
  try {
    const pictures = await run;
    const start = pictures.lastIndexOf(JPEG_START);
    return start === -1
      ? new VideoToolError('failed', 'ffmpeg produced no frame')
      : pictures.subarray(start);
  } catch (error) {
    if (error instanceof VideoToolError && error.kind === 'failed') return error;
    throw error;
  }
}

export async function extractStill(
  master: string,
  atMs: number,
  options: VideoToolOptions = {},
): Promise<Uint8Array> {
  const deadline = performance.now() + (options.timeoutMs ?? STILL_TIMEOUT_MS);
  const take = (seek: readonly string[], frames: readonly string[]) =>
    lastPicture(
      runTool(
        options.ffmpeg ?? 'ffmpeg',
        [
          ...['-hide_banner', '-nostdin', ...seek, '-i', master],
          ...['-map', '0:v:0', ...frames, ...AS_JPEG],
        ],
        Math.max(1, deadline - performance.now()),
      ),
    );
  let picture = await take(['-ss', (atMs / 1000).toFixed(3)], ONE_FRAME);
  for (const { from, frames } of FROM_THE_END) {
    if (!(picture instanceof VideoToolError)) break;
    picture = await take(['-sseof', from], frames);
  }
  if (picture instanceof VideoToolError) throw picture;
  return new Uint8Array(await sharp(picture).jpeg({ quality: 90 }).toBuffer());
}
