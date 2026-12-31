import sharp from 'sharp';
import { masterArgs } from './video-args.ts';
import { probePictures, type VideoProbe } from './video-probe.ts';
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

// The image's own ffmpeg writes no other picture format, and JPEG expects BT.601 colours.
const AS_JPEG = [
  ...['-vf', 'scale=out_color_matrix=bt601:out_range=full'],
  ...['-c:v', 'mjpeg', '-q:v', '2', '-f', 'image2pipe', '-'],
] as const;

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
    [...['-hide_banner', '-nostdin', '-ss', seconds, '-i', master], ...ONE_FRAME, ...AS_JPEG],
    options.timeoutMs ?? VIDEO_TOOL_TIMEOUT_MS,
  );
  if (frame.byteLength === 0) throw new VideoToolError('failed', 'ffmpeg produced no poster frame');
  const poster = await sharp(frame)
    .resize(POSTER_MAX_SIDE, POSTER_MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  return new Uint8Array(poster);
}

// Holds at least two frames of a master, which has 24 or more a second.
const LOOK_BACK_S = 0.1;
const JUST_AFTER_S = 0.0005;
const JPEG_START = Buffer.from([0xff, 0xd8, 0xff]);

// The frame a player shows at that moment: the last one that has begun, also while the sound goes on without a picture.
export async function extractStill(
  master: string,
  atMs: number,
  options: VideoToolOptions = {},
): Promise<Uint8Array> {
  const deadline = performance.now() + (options.timeoutMs ?? STILL_TIMEOUT_MS);
  const left = () => Math.max(1, deadline - performance.now());
  const { startS, durationS } = await probePictures(master, { ...options, timeoutMs: left() });
  const until = startS + Math.min(atMs / 1000, durationS) + JUST_AFTER_S;
  const from = Math.max(0, until - LOOK_BACK_S);
  const pictures = await runTool(
    options.ffmpeg ?? 'ffmpeg',
    [
      ...['-hide_banner', '-nostdin', '-ss', from.toFixed(6), '-t', (until - from).toFixed(6)],
      ...['-i', master, '-map', '0:v:0', '-fps_mode', 'passthrough', ...AS_JPEG],
    ],
    left(),
  );
  const start = pictures.lastIndexOf(JPEG_START);
  if (start === -1) throw new VideoToolError('failed', 'ffmpeg produced no frame');
  return new Uint8Array(await sharp(pictures.subarray(start)).jpeg({ quality: 90 }).toBuffer());
}
