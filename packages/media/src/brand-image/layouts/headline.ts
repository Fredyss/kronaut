import { setBlock, type TextBlock } from '../fit.ts';
import { logoOn, placeLogo } from '../logo.ts';
import type { Page } from '../page.ts';
import type { Layout } from './layout.ts';

const ROW_GAP = 0.03;
const MAX_ROWS = 5;

// A capital-only font fills the page line by line, like a printed poster.
function stacked(block: TextBlock, width: number, room: number): TextBlock[] | null {
  if (!block.face.capitals || block.lines.length > MAX_ROWS) return null;
  const rows = block.lines.map((line, index) => {
    const size = width / (line.right - line.left);
    return setBlock(block.face, size, [block.texts[index] ?? '']);
  });
  const height = rows.reduce((sum, row) => sum + row.height, ROW_GAP * width * (rows.length - 1));
  return height <= room ? rows : null;
}

// Beside a photo the text stands above the logo, otherwise next to it.
function footOf(page: Page, logo: number, text: number): number {
  if (!page.hasPhoto) return Math.max(logo, text);
  return Math.max(page.safe.height * 0.42, text === 0 ? logo : logo + page.px(24) + text);
}

function draw(page: Page): void {
  const { safe, paint, faces } = page;
  const logo = logoOn(page, paint);
  const bottom = safe.y + safe.height;
  const gap = page.px(40);
  const picture = page.hasPhoto ? Math.round(safe.width * 0.46) : 0;
  const side = safe.width - picture - (picture === 0 ? 0 : gap);
  const text = page.optional('text', {
    face: faces.text,
    sizes: page.steps(38, 34),
    width: page.hasPhoto ? side : Math.min(side - logo.width - gap, page.px(560)),
    height: page.px(260),
  });
  const foot = footOf(page, logo.height, text?.height ?? 0);
  const room = safe.height - foot - page.px(64);
  const headline = page.required('headline', {
    face: faces.heading,
    sizes: page.steps(400, 360, 324, 292, 263, 236, 213, 191, 172, 155, 139, 125, 113, 102, 91, 82),
    width: safe.width,
    height: room,
  });
  const poster = page.hasPhoto ? null : stacked(headline, safe.width, room);
  if (poster === null) page.text(headline, { x: safe.x, y: safe.y, fill: paint.ink });
  else {
    let y = safe.y;
    for (const row of poster) {
      page.text(row, { x: safe.x, y, fill: paint.ink });
      y += row.height + ROW_GAP * safe.width;
    }
  }
  if (page.hasPhoto) {
    const y = safe.y + headline.height + page.px(56);
    const x = safe.x + safe.width - picture;
    page.photo({ x, y, width: page.width - x, height: page.height - y });
    if (text !== null) page.text(text, { x: safe.x, y, fill: paint.ink });
  } else if (text !== null) {
    const x = safe.x + safe.width - text.width;
    page.text(text, { x, y: bottom - text.height, fill: paint.ink });
  }
  placeLogo(page, logo, safe.x, bottom - logo.height);
}

export const headline: Layout = {
  id: 'headline',
  version: 1,
  photo: 'optional',
  texts: [
    { id: 'headline', required: true, max: 120 },
    { id: 'text', required: false, max: 180 },
  ],
  draw,
};
