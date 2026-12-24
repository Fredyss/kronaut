import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ImageWorkersBusyError } from '../worker-run.ts';
import {
  cutToRatio,
  drawPage,
  PhotoError,
  PhotoLateError,
  photoFailure,
  samplePhoto,
} from './draw.ts';
import { LAYOUTS } from './layouts/index.ts';
import type { Layout } from './layouts/layout.ts';
import { type Box, FORMATS, type Format } from './page.ts';
import { channels, contrastOfLuminance, luminanceOf } from './palette.ts';
import { BrandImageError, drawnIn, replyTo } from './reply.ts';
import { COLOURS, FACES, type Faces, FORMAT_NAMES, inkBox, lay } from './testing.ts';

const LAYOUT = LAYOUTS.find(({ id }) => id === 'photo') as Layout;
const FACE = FACES[0] as Faces;
const LONG =
  'Morning light over the quiet harbour, and the first boats are already going out to sea';

interface Band {
  readonly from: number;
  readonly to: number;
  readonly colour: string;
  readonly left?: number;
}

async function banded(format: Format, below: string, bands: readonly Band[]): Promise<Uint8Array> {
  const { width, height } = FORMATS[format];
  const rects = bands.map(
    ({ from, to, colour, left = 0 }) =>
      `<rect x="${left}" width="${width}" y="${from}" height="${to - from}" fill="${colour}"/>`,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${rects.join('')}</svg>`;
  return await sharp({ create: { width, height, channels: 3, background: below } })
    .composite([{ input: Buffer.from(svg) }])
    .png()
    .toBuffer();
}

async function lowestContrast(behind: Uint8Array, box: Box, ink: string): Promise<number> {
  const { data } = await sharp(behind)
    .extract({
      left: Math.round(box.x),
      top: Math.round(box.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const found: number[] = [];
  for (let at = 0; at < data.length; at += 3 * 7) {
    const pixel = luminanceOf([...data.subarray(at, at + 3)]);
    found.push(contrastOfLuminance(pixel, luminanceOf(channels(ink))));
  }
  found.sort((a, b) => a - b);
  return found[Math.floor(found.length * 0.03)] ?? 0;
}

interface Shot {
  readonly format: Format;
  readonly photo: Uint8Array;
  readonly main?: string;
  readonly headline: string;
  readonly logo: { readonly width: number; readonly height: number };
}

async function contrasts({ format, photo, main = COLOURS.main, headline, logo }: Shot) {
  const size = FORMATS[format];
  const colours = { ...COLOURS, main };
  const page = lay(
    {
      layout: LAYOUT,
      format,
      texts: { headline, label: 'New today' },
      colours,
      logo,
      sample: await samplePhoto(photo, { ...size, background: main }),
    },
    FACE,
  );
  const behind = await drawPage({
    ...{ width: size.width, height: size.height, background: main, placeholder: colours },
    ...{
      photo,
      logos: {},
      ops: page.ops.filter(({ kind }) => kind === 'photo' || kind === 'veil'),
    },
  });
  const texts = page.ops.filter((op) => op.kind === 'text');
  return await Promise.all(texts.map((op) => lowestContrast(behind, inkBox(op) as Box, op.fill)));
}

const WIDE = { width: 900, height: 200 };
const TALL = { width: 400, height: 400 };

describe('text over a photo', () => {
  it.each(
    FORMAT_NAMES.flatMap((format) =>
      ['#d0342c', '#0a7d4f', '#1f6fd0'].flatMap((main) =>
        ['Sea air', LONG].map((headline) => ({ format, main, headline })),
      ),
    ),
  )('is readable in $format under a bright sky with $main: $headline', async (shot) => {
    const { height } = FORMATS[shot.format];
    const photo = await banded(shot.format, '#a0a0a0', [
      { from: 0, to: height * 0.4, colour: '#ffffff' },
    ]);
    for (const found of await contrasts({ ...shot, photo, logo: WIDE })) {
      expect(found).toBeGreaterThan(4.4);
    }
  });

  it('is measured where the label is drawn beside a tall logo', async () => {
    const photo = await banded('square', '#101010', [
      { from: 92, to: 152, colour: '#f4f4f4', left: 540 },
    ]);
    const found = await contrasts({ format: 'square', photo, headline: 'Sea air', logo: TALL });
    expect(Math.min(...found)).toBeGreaterThan(4.4);
  });
});

describe('a long, thin photo', () => {
  it.each([
    [10_000, 10],
    [20, 50_000],
  ])('of %i by %i is cut before it is scaled', (width, height) => {
    const box = { width: 1080, height: 1080 };
    const cut = cutToRatio({ width, height }, box);
    expect(Math.max(cut.width, cut.height)).toBeLessThanOrEqual(Math.min(width, height) * 6);
    expect(cut.left + cut.width).toBeLessThanOrEqual(width);
    expect(cut.top + cut.height).toBeLessThanOrEqual(height);
  });

  it('is drawn quickly', async () => {
    const photo = await sharp({
      create: { width: 50_000, height: 20, channels: 3, background: '#336699' },
    })
      .png()
      .toBuffer();
    const started = performance.now();
    await samplePhoto(photo, { ...FORMATS.story, background: '#ffffff' });
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('that takes too long is not called unreadable', () => {
    const corrupt = new Error('Input buffer is corrupt');
    expect(photoFailure(new Error('timeout: 72% complete'), 100)).toBeInstanceOf(PhotoLateError);
    expect(photoFailure(corrupt, 15_000)).toBeInstanceOf(PhotoLateError);
    expect(photoFailure(corrupt, 100)).toBeInstanceOf(PhotoError);
  });

  it('that takes too long is refused like a busy server', () => {
    const late = replyTo(new PhotoLateError('late'));
    expect(() => drawnIn(late)).toThrow(ImageWorkersBusyError);
    const unreadable = replyTo(new PhotoError('unreadable'));
    expect(() => drawnIn(unreadable)).toThrow(BrandImageError);
  });

  it('keeps an ordinary photo whole', () => {
    expect(cutToRatio({ width: 4000, height: 2250 }, { width: 1080, height: 1920 })).toEqual({
      ...{ left: 0, top: 0, width: 4000, height: 2250 },
    });
  });
});
