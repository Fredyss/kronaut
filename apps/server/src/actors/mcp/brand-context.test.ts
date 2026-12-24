import { describe, expect, it } from 'vitest';
import { brandContext } from './brand-context.ts';

const LONG = '\u6f22'.repeat(1000);

function gathered(count: number, archived = false) {
  const ids = Array.from({ length: count }, (_, index) => `brand_${index}`);
  const archivedAt = archived ? '2026-12-01T00:00:00Z' : null;
  return {
    brands: { items: ids.map((id) => ({ id, name: id, archivedAt })) },
    channels: { items: [] },
    savedTexts: { items: [] },
    styles: {
      items: ids.map((brandId) => ({
        brandId,
        colours: { main: '#000000', accent: '#000000', light: '#ffffff', dark: '#000000' },
        headingFont: 'geist',
        textFont: 'inter',
        layouts: ['headline'],
        backgrounds: ['main'],
        tone: { description: LONG, use: [], avoid: [], samples: [LONG, LONG] },
      })),
      catalogue: { layouts: [], formats: [] },
    },
    omitted: [],
  };
}

describe('the styles in a brand context', () => {
  it('are left out and named when they are too large together', () => {
    const context = brandContext(gathered(60));
    expect(context.omitted).toEqual(['styles']);
    expect(context.brands).toHaveLength(60);
    expect(context.brands[0]).not.toHaveProperty('style');
    expect(context).not.toHaveProperty('imageOptions');
  });

  it('come with every active brand and no archived one', () => {
    expect(brandContext(gathered(2)).brands[1]).toHaveProperty('style');
    expect(brandContext(gathered(2, true)).brands[1]).not.toHaveProperty('style');
  });
});
