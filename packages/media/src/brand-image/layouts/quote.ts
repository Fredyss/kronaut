import { setBlock } from '../fit.ts';
import { logoOn, placeLogo } from '../logo.ts';
import type { Page } from '../page.ts';
import type { Layout } from './layout.ts';

const MARK = '\u201c';

function speaker(page: Page, logoWidth: number): number {
  const { safe, faces, paint } = page;
  const side = page.hasPhoto ? page.px(120) : 0;
  const x = safe.x + (page.hasPhoto ? side + page.px(26) : 0);
  const width = safe.x + safe.width - logoWidth - page.px(40) - x;
  const name = page.required('name', {
    face: faces.strong,
    sizes: page.steps(38, 34),
    width,
    height: page.px(100),
  });
  const role = page.optional('role', {
    face: faces.text,
    sizes: page.steps(34, 31),
    width,
    height: page.px(90),
  });
  const gap = role === null ? 0 : page.px(14);
  const height = name.height + gap + (role?.height ?? 0);
  const total = Math.max(side, height);
  const y = safe.y + (total - height) / 2;
  if (page.hasPhoto) {
    page.photo({ x: safe.x, y: safe.y, width: side, height: side }, { round: true });
  }
  page.text(name, { x, y, fill: paint.ink });
  if (role !== null) page.text(role, { x, y: y + name.height + gap, fill: paint.ink });
  return total;
}

function draw(page: Page): void {
  const { safe, faces, paint } = page;
  const logo = logoOn(page, paint);
  const head = Math.max(speaker(page, logo.width), logo.height);
  placeLogo(page, logo, safe.x + safe.width - logo.width, safe.y);
  const mark = setBlock(faces.heading, page.px(220), [MARK]);
  const line = mark.lines[0];
  const markHeight = ((line?.top ?? 0) + (line?.bottom ?? 0)) * mark.size;
  const gap = page.px(36);
  const bottom = safe.y + safe.height;
  const quote = page.required('quote', {
    face: faces.heading,
    sizes: page.steps(190, 172, 155, 140, 126, 114, 103, 93, 84, 76, 68, 61, 55),
    width: safe.width,
    height: safe.height - head - page.px(64) - markHeight - gap,
  });
  const top = bottom - quote.height;
  page.text(mark, { x: safe.x, y: top - gap - markHeight, fill: paint.mark });
  page.text(quote, { x: safe.x, y: top, fill: paint.ink });
}

export const quote: Layout = {
  id: 'quote',
  version: 1,
  photo: 'optional',
  texts: [
    { id: 'quote', required: true, max: 220 },
    { id: 'name', required: true, max: 50 },
    { id: 'role', required: false, max: 60 },
  ],
  draw,
};
