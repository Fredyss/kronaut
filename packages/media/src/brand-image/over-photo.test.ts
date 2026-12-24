import { describe, expect, it } from 'vitest';
import { type PhotoSample, veilFor } from './over-photo.ts';
import { contrastOfLuminance, luminanceOf, type Paint } from './palette.ts';

const DARK: Paint = { background: '#000000', ink: '#ffffff', mark: '#ffffff', isLight: false };
const LIGHT: Paint = { background: '#ffffff', ink: '#000000', mark: '#000000', isLight: true };
const LEFT = { x: 0, y: 0, width: 5, height: 10 };
const RIGHT = { x: 5, y: 0, width: 5, height: 10 };

function halves(left: number, right: number): PhotoSample {
  const pixels = new Uint8Array(300);
  for (let i = 0; i < 100; i += 1) pixels.fill(i % 10 < 5 ? left : right, i * 3, i * 3 + 3);
  return { pixels, width: 10, height: 10, scale: 1 };
}

describe('veilFor', () => {
  it('leaves a photo alone where the text can be read already', () => {
    expect(veilFor(halves(0, 0), [LEFT], DARK, LIGHT)).toEqual({ paint: DARK, opacity: 0 });
  });

  it('turns the colours round on a photo as light as the other pair', () => {
    expect(veilFor(halves(255, 255), [LEFT], DARK, LIGHT)).toEqual({ paint: LIGHT, opacity: 0 });
  });

  it.each([90, 130, 200])('keeps WCAG AA behind every text on grey %i beside black', (grey) => {
    const { paint, opacity } = veilFor(halves(grey, 0), [LEFT, RIGHT], DARK, LIGHT);
    const fill = paint === DARK ? 0 : 255;
    for (const value of [grey, 0]) {
      const mixed = fill * opacity + value * (1 - opacity);
      const ink = paint === DARK ? 1 : 0;
      expect(contrastOfLuminance(luminanceOf([mixed, mixed, mixed]), ink)).toBeGreaterThan(4.49);
    }
  });
});
