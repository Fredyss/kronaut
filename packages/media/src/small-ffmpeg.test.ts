import { readFileSync } from 'node:fs';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { convertVideo, extractPoster, extractStill } from './video-convert.ts';
import type { VideoProbe } from './video-probe.ts';

const DOCKERFILE = new URL('../../../infra/docker/Dockerfile', import.meta.url);
const built = readFileSync(DOCKERFILE, 'utf8');

const enabled = (part: string) =>
  new Set(
    [...built.matchAll(new RegExp(`--enable-${part}=([\\w,]+)`, 'g'))].flatMap((m) =>
      m[1]?.split(','),
    ),
  );

const HAS = { encoder: enabled('encoder'), filter: enabled('filter'), muxer: enabled('muxer') };

function partsIn(run: readonly string[]): [keyof typeof HAS, string][] {
  return run.flatMap((flag, index): [keyof typeof HAS, string][] => {
    const value = run[index + 1] ?? '';
    if (flag === '-c:v' || flag === '-c:a') return [['encoder', value]];
    if (flag === '-f') return [['muxer', value]];
    if (flag !== '-vf') return [];
    return value.split(',').map((filter) => ['filter', filter.split('=')[0] ?? '']);
  });
}

const PROBE = {
  video: { width: 1920, height: 1080, rotation: 0, frameRate: 30 },
  audio: { codec: 'aac' },
} as unknown as VideoProbe;

let dir: string;
let ffmpeg: string;
let ffprobe: string;

// Fails like a build that lacks a part, while ffprobe answers.
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'kronaut-ffmpeg-'));
  ffmpeg = join(dir, 'ffmpeg');
  await writeFile(ffmpeg, `#!/bin/sh\nprintf '%s\\n' "$@" END >> "$0.log"\nexit 1\n`);
  await chmod(ffmpeg, 0o755);
  ffprobe = join(dir, 'ffprobe');
  await writeFile(ffprobe, `#!/bin/sh\necho '{"streams":[{"start_time":"0","duration":"4"}]}'\n`);
  await chmod(ffprobe, 0o755);
});

afterAll(() => rm(dir, { recursive: true, force: true }));

async function runsOf(tool: () => Promise<unknown>): Promise<string[][]> {
  await writeFile(`${ffmpeg}.log`, '');
  await expect(tool()).rejects.toMatchObject({ kind: 'failed' });
  const log = await readFile(`${ffmpeg}.log`, 'utf8');
  return log
    .split('END\n')
    .slice(0, -1)
    .map((run) => run.trimEnd().split('\n'));
}

describe('the small ffmpeg of the image', () => {
  it.each([
    ['converting', 1, () => convertVideo('in', 'out', PROBE, { ffmpeg })],
    ['the poster', 1, () => extractPoster('in', 4000, { ffmpeg })],
    ['a moment', 1, () => extractStill('in', 4000, { ffmpeg, ffprobe })],
  ])('has every part that %s needs', async (_name, count, tool) => {
    const runs = await runsOf(tool);
    expect(runs).toHaveLength(count);
    const parts = runs.flatMap(partsIn);
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.filter(([kind, name]) => !HAS[kind].has(name))).toEqual([]);
  });
});
