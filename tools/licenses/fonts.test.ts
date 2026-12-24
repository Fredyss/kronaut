import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bundledFonts, FONT_DIR, fontLicense, renderFonts } from './fonts.ts';

describe('bundled fonts', () => {
  it('are exactly the recorded files, unchanged', () => {
    const recorded = Object.assign({}, ...bundledFonts().map((font) => font.files));
    const actual = Object.fromEntries(
      readdirSync(FONT_DIR)
        .filter((file) => /\.(ttf|otf|woff2?)$/.test(file))
        .map((file) => [
          file,
          createHash('sha256')
            .update(readFileSync(join(FONT_DIR, file)))
            .digest('hex'),
        ]),
    );
    expect(actual).toEqual(recorded);
  });

  it('each ship the text of the open font licence, in the notices too', () => {
    const notices = renderFonts();
    for (const font of bundledFonts()) {
      const text = fontLicense(font);
      expect(text).toContain('SIL OPEN FONT LICENSE Version 1.1');
      expect(text).toMatch(/^Copyright \d{4} /);
      expect(notices).toContain(text);
    }
  });
});
