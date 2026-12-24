import sharp, { type OverlayOptions, type Sharp } from 'sharp';
import type { PhotoSample } from './over-photo.ts';
import type { LogoSide, Op } from './page.ts';
import type { BrandColours } from './palette.ts';
import { veilSvg } from './veil.ts';

export interface DrawInput {
  readonly width: number;
  readonly height: number;
  readonly background: string;
  readonly placeholder: BrandColours;
  readonly ops: readonly Op[];
  readonly photo: Uint8Array | null;
  readonly logos: Partial<Record<LogoSide, Uint8Array>>;
}

type VectorOp = Extract<Op, { readonly kind: 'rect' | 'text' }>;

export class PhotoError extends Error {}

export class PhotoLateError extends Error {}

type PhotoOp = Extract<Op, { readonly kind: 'photo' }>;

const PIXEL_LIMIT = 50_000_000;
const QUALITY = 92;
const SPARE_CROP = 6;
const SHARP_SECONDS = 15;

const n = (value: number) => String(Math.round(value * 1000) / 1000);

function textSvg(op: Extract<Op, { readonly kind: 'text' }>): string {
  const { block } = op;
  const scale = block.size / block.face.unitsPerEm;
  return block.lines
    .flatMap((line, index) => {
      const baseline = op.y + block.top + index * block.step;
      const start =
        op.align === 'left' ? op.x - line.left * block.size : op.x - line.right * block.size;
      return line.glyphs.map((glyph) => {
        const x = n(start + glyph.x * block.size);
        const y = n(baseline);
        return `<path transform="translate(${x} ${y}) scale(${scale} ${-scale})" fill="${op.fill}" d="${glyph.path}"/>`;
      });
    })
    .join('');
}

function vectorSvg(op: VectorOp): string {
  if (op.kind === 'text') return textSvg(op);
  return `<rect x="${n(op.x)}" y="${n(op.y)}" width="${n(op.width)}" height="${n(op.height)}" fill="${op.fill}"/>`;
}

function svgLayer(input: DrawInput, content: string): OverlayOptions {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${input.width}" height="${input.height}">${content}</svg>`;
  return { input: Buffer.from(svg), left: 0, top: 0 };
}

function placeholderSvg(op: PhotoOp, colours: BrandColours): string {
  const radius = op.round ? n(op.width / 2) : '0';
  const stops = `<stop offset="0" stop-color="${colours.accent}"/><stop offset="1" stop-color="${colours.dark}"/>`;
  return `<defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs><rect x="${n(op.x)}" y="${n(op.y)}" width="${n(op.width)}" height="${n(op.height)}" rx="${radius}" fill="url(#p)"/>`;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

// The crop looks at the photo scaled to the box's short side, so a long, thin photo would become a huge strip.
export function cutToRatio(photo: Size, box: Size): Size & { left: number; top: number } {
  const ratio = box.width / box.height;
  const width = Math.min(photo.width, Math.ceil(photo.height * ratio * SPARE_CROP));
  const height = Math.min(photo.height, Math.ceil((photo.width / ratio) * SPARE_CROP));
  return {
    left: Math.floor((photo.width - width) / 2),
    top: Math.floor((photo.height - height) / 2),
    width,
    height,
  };
}

async function openPhoto(bytes: Uint8Array, box: Size): Promise<Sharp> {
  const photo = sharp(bytes, { limitInputPixels: PIXEL_LIMIT, failOn: 'error' });
  const { autoOrient } = await photo.metadata();
  return photo.rotate().timeout({ seconds: SHARP_SECONDS }).extract(cutToRatio(autoOrient, box));
}

// Another image that ends at the same moment can take the word "timeout" off the message, so the time counts too.
export function photoFailure(cause: unknown, elapsedMs: number): Error {
  const late = cause instanceof Error && cause.message.includes('timeout:');
  return late || elapsedMs >= SHARP_SECONDS * 1000
    ? new PhotoLateError('the photo took too long', { cause })
    : new PhotoError('the photo cannot be read', { cause });
}

async function photoLayer(bytes: Uint8Array, op: PhotoOp): Promise<OverlayOptions> {
  const width = Math.round(op.width);
  const height = Math.round(op.height);
  const started = performance.now();
  const failed = (cause: unknown) => {
    throw photoFailure(cause, performance.now() - started);
  };
  const photo = await openPhoto(bytes, { width, height }).catch(failed);
  const fitted = photo.toColorspace('srgb').resize(width, height, {
    fit: 'cover',
    position: op.crop === 'subject' ? 'attention' : 'centre',
  });
  if (op.round) {
    const r = width / 2;
    const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><circle cx="${r}" cy="${r}" r="${r}"/></svg>`;
    fitted.ensureAlpha().composite([{ input: Buffer.from(mask), blend: 'dest-in' }]);
  }
  const input = await fitted.png().toBuffer().catch(failed);
  return { input, left: Math.round(op.x), top: Math.round(op.y) };
}

const SAMPLE_WIDTH = 120;

export async function samplePhoto(
  bytes: Uint8Array,
  page: { readonly width: number; readonly height: number; readonly background: string },
): Promise<PhotoSample> {
  const { width: pageWidth, height: pageHeight, background } = page;
  const size = { width: pageWidth, height: pageHeight };
  const box = { kind: 'photo', x: 0, y: 0, ...size, round: false, crop: 'subject' } as const;
  const { input } = await photoLayer(bytes, box);
  const { data, info } = await sharp(input as Buffer)
    .flatten({ background })
    .resize(SAMPLE_WIDTH)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  return { pixels: data, width, height, scale: width / pageWidth };
}

async function logoLayer(
  bytes: Uint8Array,
  op: Extract<Op, { readonly kind: 'logo' }>,
): Promise<OverlayOptions> {
  const input = await sharp(bytes, { limitInputPixels: PIXEL_LIMIT, failOn: 'error' })
    .resize(Math.round(op.width), Math.round(op.height), { fit: 'inside' })
    .png()
    .toBuffer();
  return { input, left: Math.round(op.x), top: Math.round(op.y) };
}

function vectorOf(input: DrawInput, op: Op, index: number): string | null {
  if (op.kind === 'rect' || op.kind === 'text') return vectorSvg(op);
  if (op.kind === 'veil') return veilSvg(op, `v${index}`);
  if (op.kind === 'photo' && input.photo === null) return placeholderSvg(op, input.placeholder);
  return null;
}

async function pictureOf(input: DrawInput, op: Op): Promise<OverlayOptions> {
  if (op.kind === 'photo' && input.photo !== null) return await photoLayer(input.photo, op);
  const logo = op.kind === 'logo' ? input.logos[op.side] : undefined;
  if (op.kind !== 'logo' || logo === undefined) throw new Error(`no bytes for the ${op.kind}`);
  return await logoLayer(logo, op);
}

async function layers(input: DrawInput): Promise<OverlayOptions[]> {
  const out: OverlayOptions[] = [];
  let vectors = '';
  for (const [index, op] of input.ops.entries()) {
    const vector = vectorOf(input, op, index);
    if (vector !== null) {
      vectors += vector;
      continue;
    }
    if (vectors !== '') out.push(svgLayer(input, vectors));
    vectors = '';
    out.push(await pictureOf(input, op));
  }
  if (vectors !== '') out.push(svgLayer(input, vectors));
  return out;
}

export async function drawPage(input: DrawInput): Promise<Uint8Array> {
  const base = sharp({
    create: { width: input.width, height: input.height, channels: 3, background: input.background },
  });
  return await base
    .composite(await layers(input))
    .jpeg({ quality: QUALITY, chromaSubsampling: '4:4:4' })
    .toBuffer();
}
