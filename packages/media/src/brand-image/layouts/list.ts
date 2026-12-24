import { charactersThatFit, setBlock, type TextBlock } from '../fit.ts';
import { logoBottomRight } from '../logo.ts';
import { LayoutError, type Page } from '../page.ts';
import type { Layout } from './layout.ts';

const POINTS = ['point1', 'point2', 'point3', 'point4', 'point5'] as const;
const ROW_PADDING = 22;
const DESCENT = 0.24;

function rowHeight(block: TextBlock): number {
  return (block.face.capHeight + DESCENT) * block.size + block.step * (block.lines.length - 1);
}

interface Rows {
  readonly blocks: readonly TextBlock[];
  readonly size: number;
}

function rowsAt(page: Page, size: number, width: number): Rows {
  const blocks = POINTS.flatMap((textId) => {
    const block = page.optional(textId, {
      face: page.faces.heading,
      sizes: [size],
      width,
      height: size * 2.7,
    });
    return block === null ? [] : [block];
  });
  return { blocks, size };
}

// Five points of one line always have room, so a point that takes more lines is the one to shorten.
function tooMuch(page: Page, { blocks, size }: Rows, width: number): LayoutError {
  const ids = POINTS.filter((id) => page.texts[id] !== undefined);
  const lines = blocks.map((block) => block.lines.length);
  const index = lines.indexOf(Math.max(...lines));
  const [textId = 'point1', block] = [ids[index], blocks[index]];
  const fits = charactersThatFit({
    text: page.texts[textId] ?? '',
    face: page.faces.heading,
    sizes: [size],
    width,
    height: (block?.height ?? 0) - size / 2,
  });
  return new LayoutError({ kind: 'text_too_long', textId, fits });
}

function fitRows(page: Page, room: number, width: number): Rows {
  const pad = 2 * page.px(ROW_PADDING);
  let last: LayoutError | null = null;
  for (const size of page.steps(74, 67, 60, 54, 48, 43, 38)) {
    try {
      const rows = rowsAt(page, size, width);
      const height = rows.blocks.reduce((sum, block) => sum + rowHeight(block) + pad, 0);
      if (height <= room) return rows;
      last = tooMuch(page, rows, width);
    } catch (error) {
      if (!(error instanceof LayoutError)) throw error;
      last = error;
    }
  }
  throw last;
}

function draw(page: Page): void {
  const { safe, faces, paint } = page;
  const logo = logoBottomRight(page, paint);
  const title = page.required('title', {
    face: faces.heading,
    sizes: page.steps(170, 153, 138, 124, 111, 100, 90, 81, 73, 66),
    width: safe.width,
    height: safe.height * (page.wide ? 0.24 : 0.27),
  });
  page.text(title, { x: safe.x, y: safe.y, fill: paint.ink });
  const top = safe.y + title.height + page.px(48);
  // A wide page is short, so there the logo stands beside the points.
  const width = page.wide ? safe.width - logo.width - page.px(72) : safe.width;
  const under = page.wide ? 0 : logo.height + page.px(36);
  const room = safe.y + safe.height - under - top;
  const indent = page.px(72);
  const { blocks, size } = fitRows(page, room, width - indent);
  const used = blocks.reduce((sum, block) => sum + rowHeight(block), 0);
  const spare = Math.min((room - used) / blocks.length, page.px(110));
  let y = top;
  for (const [index, block] of blocks.entries()) {
    page.rect({ x: safe.x, y, width, height: page.px(2) }, paint.ink);
    const line = y + spare / 2 + page.px(6);
    const capTop = line - (block.top - block.face.capHeight * size);
    const digit = setBlock(faces.strong, page.px(32), [String(index + 1)]);
    page.text(digit, { x: safe.x, y: capTop + block.top - digit.top, fill: paint.ink });
    page.text(block, { x: safe.x + indent, y: capTop, fill: paint.ink });
    y += rowHeight(block) + spare;
  }
}

export const list: Layout = {
  id: 'list',
  version: 1,
  photo: 'none',
  texts: [
    { id: 'title', required: true, max: 60 },
    { id: 'point1', required: true, max: 70 },
    { id: 'point2', required: true, max: 70 },
    { id: 'point3', required: false, max: 70 },
    { id: 'point4', required: false, max: 70 },
    { id: 'point5', required: false, max: 70 },
  ],
  draw,
};
