import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import type { BrandImageRequest, BrandLook } from './protocol.ts';
import { drawBrandImage, prepareLogo } from './render.ts';

const COLOURS = { main: '#1743ff', accent: '#ffd60a', light: '#ffffff', dark: '#0a0f24' };

async function solid(width: number, height: number, background: string): Promise<Uint8Array> {
  return await sharp({ create: { width, height, channels: 4, background } })
    .png()
    .toBuffer();
}

async function look(): Promise<BrandLook> {
  return {
    colours: COLOURS,
    headingFont: 'archivo',
    textFont: 'inter',
    logos: { onDark: await solid(300, 60, '#ff0000') },
  };
}

async function job(change: Partial<BrandImageRequest> = {}): Promise<BrandImageRequest> {
  return {
    layout: 'headline',
    format: 'square',
    texts: { headline: 'Šesť kilometrov' },
    look: await look(),
    photo: null,
    ...change,
  };
}

async function pixel(bytes: Uint8Array, left: number, top: number): Promise<number[]> {
  const { data } = await sharp(bytes)
    .extract({ left, top, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return [...data];
}

function near(actual: readonly number[], wanted: readonly number[]) {
  for (const [index, value] of wanted.entries()) {
    expect(Math.abs((actual[index] ?? -99) - value)).toBeLessThanOrEqual(6);
  }
}

describe('drawBrandImage', () => {
  it('gives the same bytes for the same input, on the brand colour with the logo in its corner', async () => {
    const first = await drawBrandImage(await job());
    const second = await drawBrandImage(await job());
    expect(Buffer.from(first.bytes).equals(Buffer.from(second.bytes))).toBe(true);
    expect([first.width, first.height]).toEqual([1080, 1080]);
    const { format, exif } = await sharp(first.bytes).metadata();
    expect(format).toBe('jpeg');
    expect(exif).toBeUndefined();
    near(await pixel(first.bytes, 5, 5), [0x17, 0x43, 0xff]);
    near(await pixel(first.bytes, 60 + 20, 1080 - 60 - 20), [255, 0, 0]);
  });

  it('draws markup in a text as plain characters', async () => {
    const plain = await drawBrandImage(await job({ texts: { headline: 'a' } }));
    const markup = await drawBrandImage(
      await job({ texts: { headline: '<rect width="9999" height="9999"/>' } }),
    );
    near(await pixel(markup.bytes, 5, 5), [0x17, 0x43, 0xff]);
    expect(Buffer.from(plain.bytes).equals(Buffer.from(markup.bytes))).toBe(false);
  });

  it('puts the photo where the layout wants it', async () => {
    const photo = await solid(800, 800, '#00aa55');
    const drawn = await drawBrandImage(
      await job({ layout: 'product', texts: { name: 'Hoodie' }, photo }),
    );
    near(await pixel(drawn.bytes, 540, 100), [0, 0xaa, 0x55]);
    near(await pixel(drawn.bytes, 10, 1070), [0x17, 0x43, 0xff]);
  });

  it('asks for a photo, but sketches the layout without one', async () => {
    await expect(
      drawBrandImage(await job({ layout: 'product', texts: { name: 'Hoodie' } })),
    ).rejects.toMatchObject({
      problem: { kind: 'photo_required' },
    });
    const sketch = await drawBrandImage(
      await job({ layout: 'product', texts: { name: 'Hoodie' }, sketch: true }),
    );
    expect(sketch.width).toBe(1080);
  });

  it('refuses a photo the layout has no place for, and one it cannot read', async () => {
    const photo = await solid(10, 10, '#00aa55');
    await expect(
      drawBrandImage(await job({ layout: 'number', texts: { number: '3', text: 'days' }, photo })),
    ).rejects.toMatchObject({
      problem: { kind: 'photo_not_used' },
    });
    const broken = photo.slice(0, 40);
    await expect(
      drawBrandImage(await job({ layout: 'product', texts: { name: 'Hoodie' }, photo: broken })),
    ).rejects.toMatchObject({ problem: { kind: 'photo_unreadable' } });
  });

  it('says how much of a long text fits', async () => {
    const headline = 'Nekonečne dlhý nadpis '.repeat(30).trim();
    await expect(drawBrandImage(await job({ texts: { headline } }))).rejects.toMatchObject({
      problem: { kind: 'text_too_long', textId: 'headline', fits: expect.any(Number) },
    });
  });
});

describe('a text too long that ends inside accents', () => {
  it.each([161, 163, 165, 167])('is refused as too long at %i letters', async (length) => {
    const text = `${'W'.repeat(length - 60)}${'k\u0308\u030c'.repeat(20)}`;
    const request = await job({
      look: { ...(await look()), textFont: 'source-serif-4' },
      texts: { headline: 'A', text },
    });
    await expect(drawBrandImage(request)).rejects.toMatchObject({
      problem: { kind: 'text_too_long', textId: 'text' },
    });
  });
});

describe('a text too long in letters with several accents', () => {
  it('says how much fits in whole letters, close to the most that do', async () => {
    const letter = 'k\u0308\u030c';
    const base = { layout: 'headline', format: 'square' } as const;
    const styled = { ...(await look()), textFont: 'source-serif-4' };
    const text = (letters: number) => letter.repeat(letters);
    const refusal = drawBrandImage(
      await job({ ...base, look: styled, texts: { headline: 'A', text: text(55) } }),
    ).then(
      () => null,
      (error: { problem: { fits: number } }) => error.problem.fits,
    );
    const fits = await refusal;
    expect(fits).not.toBeNull();
    expect((fits ?? 0) % 3).toBe(0);
    expect(fits).toBeGreaterThan(60);
  });
});

describe('a photo with transparent parts', () => {
  it('is measured as it is seen, so the text over it stays readable', async () => {
    const request = await job({
      layout: 'photo',
      background: 'light',
      texts: { headline: 'IIIIIIIIIIIIIIIIIIIIIIII' },
      photo: await solid(1080, 1080, '#00000000'),
    });
    const { bytes } = await drawBrandImage(request);
    const { channels } = await sharp(bytes).greyscale().stats();
    expect(channels[0]?.min).toBeLessThan(40);
  });
});

describe('prepareLogo', () => {
  it.each([
    [4, 1200],
    [600, 12],
    [6, 6],
  ])('refuses a logo of %i by %i', async (width, height) => {
    await expect(prepareLogo(await solid(width, height, '#ff0000'))).rejects.toMatchObject({
      kind: 'too_narrow',
    });
  });

  it('cuts the empty border off and keeps the transparency', async () => {
    const mark = await solid(100, 40, '#ff0000');
    const padded = await sharp({
      create: { width: 400, height: 400, channels: 4, background: '#00000000' },
    })
      .composite([{ input: Buffer.from(mark), left: 50, top: 90 }])
      .webp({ lossless: true })
      .toBuffer();
    const logo = await prepareLogo(padded);
    expect([logo.width, logo.height]).toEqual([100, 40]);
    expect(await sharp(logo.bytes).metadata()).toMatchObject({ format: 'png', hasAlpha: true });
  });

  it('makes a large logo smaller', async () => {
    const logo = await prepareLogo(await solid(3000, 600, '#ff0000'));
    expect([logo.width, logo.height]).toEqual([1200, 240]);
  });

  it.each([
    ['an SVG', '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>', 'unsupported'],
    ['a GIF', 'GIF89a', 'unsupported'],
    ['nothing', '', 'unsupported'],
    ['a broken PNG', '\x89PNG\r\n\x1a\n and no more', 'undecodable'],
  ])('refuses %s', async (_name, content, kind) => {
    await expect(prepareLogo(Buffer.from(content, 'latin1'))).rejects.toMatchObject({ kind });
  });

  it('refuses a JPEG, which has no transparency', async () => {
    const jpeg = await sharp(await solid(10, 10, '#ff0000'))
      .jpeg()
      .toBuffer();
    await expect(prepareLogo(jpeg)).rejects.toMatchObject({ kind: 'unsupported' });
  });

  it('refuses a logo that is fully transparent', async () => {
    await expect(prepareLogo(await solid(10, 10, '#ff000000'))).rejects.toMatchObject({
      kind: 'empty',
    });
  });

  it('refuses more pixels than the limit', async () => {
    const huge = await sharp({
      create: { width: 6000, height: 6000, channels: 3, background: '#ff0000' },
    })
      .png()
      .toBuffer();
    await expect(prepareLogo(huge)).rejects.toMatchObject({ kind: 'too_many_pixels' });
  });
});
