import type { Box } from './page.ts';
import { channels, contrastOfLuminance, luminanceOf, type Paint } from './palette.ts';

export interface PhotoSample {
  readonly pixels: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

export interface Veil {
  readonly paint: Paint;
  readonly opacity: number;
}

const TEXT_CONTRAST = 4.5;
const STEP = 0.05;
const OUTLIERS = 0.02;
const PREFERENCE = 0.15;

function pixelsIn({ pixels, width, height, scale }: PhotoSample, box: Box): number[][] {
  const out: number[][] = [];
  const right = Math.min(width, Math.ceil((box.x + box.width) * scale));
  const bottom = Math.min(height, Math.ceil((box.y + box.height) * scale));
  for (let y = Math.max(0, Math.floor(box.y * scale)); y < bottom; y += 1) {
    for (let x = Math.max(0, Math.floor(box.x * scale)); x < right; x += 1) {
      const at = (y * width + x) * 3;
      out.push([...pixels.subarray(at, at + 3)]);
    }
  }
  return out;
}

function opacityFor(pixels: readonly number[][], paint: Paint): number {
  const fill = channels(paint.background);
  const ink = luminanceOf(channels(paint.ink));
  const allowed = pixels.length * OUTLIERS;
  for (let opacity = 0; opacity < 1; opacity += STEP) {
    const unreadable = pixels.filter((pixel) => {
      const mixed = pixel.map((value, c) => (fill[c] ?? 0) * opacity + value * (1 - opacity));
      return contrastOfLuminance(luminanceOf(mixed), ink) < TEXT_CONTRAST;
    });
    if (unreadable.length <= allowed) return opacity;
  }
  return 1;
}

export function veilFor(
  sample: PhotoSample,
  boxes: readonly Box[],
  own: Paint,
  other: Paint,
): Veil {
  const areas = boxes.map((box) => pixelsIn(sample, box));
  const veil = (paint: Paint): Veil => ({
    paint,
    opacity: Math.max(0, ...areas.map((pixels) => opacityFor(pixels, paint))),
  });
  const first = veil(own);
  const second = veil(other);
  return second.opacity + PREFERENCE < first.opacity ? second : first;
}
