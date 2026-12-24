import type { Box, LogoSide, LogoSize, Page } from './page.ts';
import type { Paint } from './palette.ts';

const AREA = 17_000;
const MAX_WIDTH = 300;
const MAX_HEIGHT = 104;
const CHIP_PADDING = 20;

export interface PlacedLogo {
  readonly width: number;
  readonly height: number;
  readonly side: LogoSide;
  readonly chip: string | null;
}

function scaled(page: Page, logo: LogoSize, share: number): LogoSize {
  const scale =
    share *
    Math.min(
      Math.sqrt(AREA / (logo.width * logo.height)),
      MAX_WIDTH / logo.width,
      MAX_HEIGHT / logo.height,
    );
  return {
    width: Math.max(1, page.px(logo.width * scale)),
    height: Math.max(1, page.px(logo.height * scale)),
  };
}

export function logoOn(page: Page, paint: Paint, share = 1): PlacedLogo {
  const wanted: LogoSide = paint.isLight ? 'onLight' : 'onDark';
  const own = page.logos[wanted];
  if (own !== undefined) return { ...scaled(page, own, share), side: wanted, chip: null };
  const side: LogoSide = paint.isLight ? 'onDark' : 'onLight';
  const other = page.logos[side];
  if (other === undefined) throw new Error('a brand style without a logo');
  const size = scaled(page, other, share);
  const padding = 2 * page.px(CHIP_PADDING);
  return {
    width: size.width + padding,
    height: size.height + padding,
    side,
    chip: side === 'onLight' ? page.colours.light : page.colours.dark,
  };
}

export function placeLogo(page: Page, logo: PlacedLogo, x: number, y: number): void {
  const inset = logo.chip === null ? 0 : page.px(CHIP_PADDING);
  if (logo.chip !== null) {
    page.rect({ x, y, width: logo.width, height: logo.height }, logo.chip);
  }
  const box: Box = {
    x: x + inset,
    y: y + inset,
    width: logo.width - 2 * inset,
    height: logo.height - 2 * inset,
  };
  page.ops.push({ kind: 'logo', side: logo.side, ...box });
}

export function logoBottomRight(page: Page, paint: Paint): PlacedLogo {
  const logo = logoOn(page, paint);
  const { safe } = page;
  placeLogo(page, logo, safe.x + safe.width - logo.width, safe.y + safe.height - logo.height);
  return logo;
}
