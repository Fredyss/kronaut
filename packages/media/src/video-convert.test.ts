import { spawnSync } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { convertVideo, extractPoster, extractStill, POSTER_MAX_SIDE } from './video-convert.ts';
import { probeVideo } from './video-probe.ts';
import { VideoToolError } from './video-run.ts';

const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const SLOW_MS = 120_000;

let dir: string;

function lavfi(output: string, size: string, audio: boolean): void {
  const args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y'];
  args.push('-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=30:duration=4`);
  if (audio) args.push('-f', 'lavfi', '-i', 'sine=frequency=440:duration=4');
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv444p', ...(audio ? ['-c:a', 'aac'] : []), output);
  const result = spawnSync('ffmpeg', args);
  if (result.status !== 0) throw new Error(result.stderr.toString());
}

// Red until 2.002 s, green until 4.004 s, blue until 5.005 s, and 30 s of sound if there is any.
async function makeCutMaster(sound: boolean): Promise<string> {
  const name = sound ? 'cuts-sound' : 'cuts-silent';
  const [input, master] = [join(dir, `${name}.mp4`), join(dir, `${name}-master.mp4`)];
  const part = (colour: string, frames: number) => [
    ...['-f', 'lavfi', '-i', `color=${colour}:s=320x240:r=30000/1001,trim=end_frame=${frames}`],
  ];
  const made = spawnSync('ffmpeg', [
    ...['-y', ...part('red', 60), ...part('lime', 60), ...part('blue', 30)],
    ...(sound ? ['-f', 'lavfi', '-i', 'sine=duration=30'] : []),
    ...['-filter_complex', '[0][1][2]concat=n=3[v]', '-map', '[v]'],
    ...(sound ? ['-map', '3:a', '-c:a', 'aac'] : []),
    ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', input],
  ]);
  if (made.status !== 0) throw new Error(made.stderr.toString());
  await convertVideo(input, master, await probeVideo(input));
  return master;
}

const cuts = new Map<boolean, Promise<string>>();

function cutMaster(sound: boolean): Promise<string> {
  const made = cuts.get(sound) ?? makeCutMaster(sound);
  cuts.set(sound, made);
  return made;
}

function streams(path: string): Record<string, string>[] {
  const result = spawnSync('ffprobe', [
    ...['-v', 'error', '-print_format', 'json', '-show_entries'],
    ...['stream=codec_type,codec_name,profile,pix_fmt,width,height,sample_rate,channels', path],
  ]);
  return (JSON.parse(result.stdout.toString()) as { streams: Record<string, string>[] }).streams;
}

function topLevelBoxes(bytes: Buffer): string[] {
  const types: string[] = [];
  let offset = 0;
  while (offset + 8 <= bytes.byteLength) {
    let size = bytes.readUInt32BE(offset);
    if (size === 1) size = Number(bytes.readBigUInt64BE(offset + 8));
    if (size === 0) size = bytes.byteLength - offset;
    types.push(bytes.toString('latin1', offset + 4, offset + 8));
    if (size < 8) break;
    offset += size;
  }
  return types;
}

async function expectKind(promise: Promise<unknown>, kind: string): Promise<void> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(VideoToolError);
  expect((error as VideoToolError).kind).toBe(kind);
}

describe.skipIf(!hasFfmpeg)('video tools against ffmpeg', () => {
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'kronaut-video-'));
    lavfi(join(dir, 'landscape.mp4'), '1280x720', true);
    lavfi(join(dir, 'portrait.mp4'), '1080x1920', false);
  }, SLOW_MS);

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  it.each([
    { name: 'landscape', audio: true, width: 1280, height: 720 },
    { name: 'portrait', audio: false, width: 1080, height: 1920 },
  ])(
    'converts the $name source to the master profile with a poster',
    async ({ name, audio, width, height }) => {
      const input = join(dir, `${name}.mp4`);
      const output = join(dir, `${name}-master.mp4`);
      const probe = await probeVideo(input);
      expect(probe.video).toMatchObject({ width, height, rotation: 0, frameRate: 30 });
      expect(probe.audio).toBe(audio);
      expect(probe.durationMs).toBeGreaterThanOrEqual(3900);

      await convertVideo(input, output, probe);
      const [video, ...rest] = streams(output);
      expect(video).toMatchObject({ codec_type: 'video', codec_name: 'h264', profile: 'High' });
      expect(video).toMatchObject({ pix_fmt: 'yuv420p', width, height });
      if (audio) {
        expect(rest).toEqual([
          expect.objectContaining({ codec_name: 'aac', sample_rate: '48000', channels: 2 }),
        ]);
      } else {
        expect(rest).toEqual([]);
      }
      const boxes = topLevelBoxes(await readFile(output));
      expect(boxes).toContain('mdat');
      expect(boxes.indexOf('moov')).toBeGreaterThan(-1);
      expect(boxes.indexOf('moov')).toBeLessThan(boxes.indexOf('mdat'));

      const poster = await extractPoster(output, probe.durationMs ?? 0);
      const meta = await sharp(poster).metadata();
      expect(meta.format).toBe('webp');
      expect(Math.max(meta.width ?? 0, meta.height ?? 0)).toBe(POSTER_MAX_SIDE);
    },
    SLOW_MS,
  );

  it(
    'takes a still in full size at the moment asked for, and the last frame past the end',
    async () => {
      const input = join(dir, 'portrait.mp4');
      const early = await extractStill(input, 500);
      expect(await sharp(early).metadata()).toMatchObject({
        format: 'jpeg',
        width: 1080,
        height: 1920,
      });
      expect(Buffer.from(await extractStill(input, 500)).equals(early)).toBe(true);
      const last = Buffer.from(await extractStill(input, 3967));
      expect(last.equals(early)).toBe(false);
      expect(last.equals(await extractStill(input, 60_000))).toBe(true);
    },
    SLOW_MS,
  );

  it.each([
    ['at the start', true, 0, 'red'],
    ['at the start of a silent video', false, 0, 'red'],
    ['between the last frame before a cut and the cut', true, 2001, 'red'],
    ['between those two in a silent video', false, 2001, 'red'],
    ['just after a cut', true, 2010, 'green'],
    ['just after a cut in a silent video', false, 2010, 'green'],
    ['at the end of a silent video', false, 5005, 'blue'],
    ['while only the sound goes on', true, 5500, 'blue'],
    ['long after the picture has ended', true, 28_000, 'blue'],
  ])(
    'takes the frame that is on screen %s',
    async (_name, sound, atMs, colour) => {
      const still = await extractStill(await cutMaster(sound), atMs);
      const { channels } = await sharp(still).stats();
      const means = channels.map(({ mean }) => mean);
      expect(['red', 'green', 'blue'][means.indexOf(Math.max(...means))]).toBe(colour);
    },
    SLOW_MS,
  );

  it(
    'keeps the colours of the video in a still and in the poster',
    async () => {
      const [input, master] = [join(dir, 'colour.mp4'), join(dir, 'colour-master.mp4')];
      const colour = ['-f', 'lavfi', '-i', 'color=0x20C040:s=320x240:r=30:d=2', input];
      expect(spawnSync('ffmpeg', ['-y', ...colour]).status).toBe(0);
      await convertVideo(input, master, await probeVideo(input));
      for (const picture of [await extractStill(master, 500), await extractPoster(master, 2000)]) {
        const { channels } = await sharp(picture).stats();
        const [red = 0, green = 0, blue = 0] = channels.map(({ mean }) => mean);
        const off = [red - 0x20, green - 0xc0, blue - 0x40].map(Math.abs);
        expect(Math.max(...off)).toBeLessThan(8);
      }
    },
    SLOW_MS,
  );

  it('reports a missing binary', async () => {
    const input = join(dir, 'landscape.mp4');
    await expectKind(probeVideo(input, { ffprobe: join(dir, 'no-ffprobe') }), 'missing');
    await expectKind(extractPoster(input, 4000, { ffmpeg: join(dir, 'no-ffmpeg') }), 'missing');
  });

  it('reports a cut-off input as failed', async () => {
    const cutOff = join(dir, 'cut-off.mp4');
    const whole = await readFile(join(dir, 'landscape.mp4'));
    await writeFile(cutOff, whole.subarray(0, 4096));
    await expectKind(probeVideo(cutOff), 'failed');
  });

  it('reports a tool killed by a signal as killed', async () => {
    const tool = join(dir, 'self-kill');
    await writeFile(tool, '#!/bin/sh\nkill -9 $$\n');
    await chmod(tool, 0o755);
    await expectKind(probeVideo(join(dir, 'landscape.mp4'), { ffprobe: tool }), 'killed');
  });

  it('kills a run that exceeds its timeout', async () => {
    const input = join(dir, 'landscape.mp4');
    const probe = await probeVideo(input);
    await expectKind(
      convertVideo(input, join(dir, 'slow.mp4'), probe, { timeoutMs: 1 }),
      'timeout',
    );
  });
});
