export interface BrandColours {
  readonly main: string;
  readonly accent: string;
  readonly light: string;
  readonly dark: string;
}

export type Background = keyof BrandColours;
export const BACKGROUNDS = [
  'main',
  'accent',
  'light',
  'dark',
] as const satisfies readonly Background[];

const TEXT_CONTRAST = 4.5;
const SHAPE_CONTRAST = 3;

export interface Paint {
  readonly background: string;
  readonly ink: string;
  readonly mark: string;
  readonly isLight: boolean;
}

function linear(value: number): number {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

export function channels(hex: string): readonly number[] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

export function luminanceOf([red = 0, green = 0, blue = 0]: readonly number[]): number {
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);
}

function luminance(hex: string): number {
  return luminanceOf(channels(hex));
}

export function contrastOfLuminance(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function contrast(a: string, b: string): number {
  return contrastOfLuminance(luminance(a), luminance(b));
}

function strongest(background: string, candidates: readonly string[]): string {
  return candidates.reduce((best, next) =>
    contrast(next, background) > contrast(best, background) ? next : best,
  );
}

export function readableBackgrounds(colours: BrandColours): Background[] {
  return BACKGROUNDS.filter((background) => paintFor(colours, background) !== null);
}

export function paintFor(colours: BrandColours, name: Background): Paint | null {
  const background = colours[name];
  const ink = strongest(background, [colours.light, colours.dark]);
  if (contrast(ink, background) < TEXT_CONTRAST) return null;
  const mark =
    [colours.accent, colours.main].find((c) => contrast(c, background) >= SHAPE_CONTRAST) ?? ink;
  return { background, ink, mark, isLight: luminance(background) > luminance(ink) };
}
