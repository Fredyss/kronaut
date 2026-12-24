import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './collect.ts';

export interface BundledFont {
  readonly id: string;
  readonly name: string;
  readonly package: string;
  readonly files: Readonly<Record<string, string>>;
}

export const FONT_DIR = join(ROOT, 'packages', 'media', 'fonts');

export function bundledFonts(): BundledFont[] {
  return JSON.parse(readFileSync(join(FONT_DIR, 'sources.json'), 'utf8')) as BundledFont[];
}

export function fontLicense(font: BundledFont): string {
  return readFileSync(join(FONT_DIR, 'licenses', `${font.id}.txt`), 'utf8').trimEnd();
}

export function renderFonts(): string {
  const entries = bundledFonts().map((font) =>
    [
      `${font.name} (font)`,
      'License: OFL-1.1',
      `Source: ${font.package}, unmodified`,
      '',
      fontLicense(font),
    ].join('\n'),
  );
  return `Fonts for brand images\n\n${entries.join('\n\n')}\n`;
}
