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

function rowsAt(page: Page, size: number, indent: number): Rows {
  const blocks = POINTS.flatMap((textId) => {
    const block = page.optional(textId, {
      face: page.faces.heading,
      sizes: [size],
      width: page.safe.width - indent,
      height: size * 2.7,
    });
    return block === null ? [] : [block];
  });
  return { blocks, size };
}

function tooMuch(page: Page, indent: number, size: number): LayoutError {
  const [textId = 'point1', text = ''] = Object.entries(page.texts)
    .filter(([id]) => id !== 'title')
    .reduce((longest, next) => (next[1].length > longest[1].length ? next : longest));
  const fits = charactersThatFit({
    text,
    face: page.faces.heading,
    sizes: [size],
    width: page.safe.width - indent,
    height: size * 1.4,
  });
  return new LayoutError({ kind: 'text_too_long', textId, fits });
}

function fitRows(page: Page, room: number, indent: number): Rows {
  const pad = 2 * page.px(ROW_PADDING);
  const sizes = page.steps(74, 67, 60, 54, 48, 43, 38);
  let last: LayoutError | null = null;
  for (const size of sizes) {
    try {
      const rows = rowsAt(page, size, indent);
      const height = rows.blocks.reduce((sum, block) => sum + rowHeight(block) + pad, 0);
      if (height <= room) return rows;
      last = null;
    } catch (error) {
      if (!(error instanceof LayoutError)) throw error;
      last = error;
    }
  }
  throw last ?? tooMuch(page, indent, sizes.at(-1) ?? 0);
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
  const room = safe.y + safe.height - logo.height - page.px(36) - top;
  const indent = page.px(72);
  const { blocks, size } = fitRows(page, room, indent);
  const used = blocks.reduce((sum, block) => sum + rowHeight(block), 0);
  const spare = Math.min((room - used) / blocks.length, page.px(110));
  let y = top;
  for (const [index, block] of blocks.entries()) {
    page.rect({ x: safe.x, y, width: safe.width, height: page.px(2) }, paint.ink);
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
