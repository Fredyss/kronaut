import { logoOn, placeLogo } from '../logo.ts';
import type { Page } from '../page.ts';
import type { Layout } from './layout.ts';

function draw(page: Page): void {
  const { safe, faces, paint } = page;
  const logo = logoOn(page, paint, 0.78);
  const inset = page.px(36);
  const price = page.optional('price', {
    face: faces.heading,
    sizes: page.steps(78, 68, 60),
    width: safe.width * 0.4,
    height: page.px(120),
  });
  const gap = page.px(48);
  const name = page.required('name', {
    face: faces.heading,
    sizes: page.steps(78, 68, 60, 52),
    width: safe.width - (price === null ? 0 : price.width + gap),
    height: page.px(200),
  });
  const text = page.optional('text', {
    face: faces.text,
    sizes: page.steps(34, 31),
    width: safe.width - logo.width - gap,
    height: page.px(130),
  });
  const start = safe.y - page.margin + inset;
  const bottom = safe.y + safe.height + page.margin - inset - page.px(12);
  const foot = Math.max(logo.height, text?.height ?? 0);
  const top = bottom - foot - page.px(36) - name.height;
  page.photo(
    {
      x: inset,
      y: start,
      width: page.width - 2 * inset,
      height: Math.round(top - page.px(44) - start),
    },
    { crop: 'centre' },
  );
  const right = page.width - inset;
  page.text(name, { x: inset, y: top, fill: paint.ink });
  if (price !== null) page.text(price, { x: right, y: top, fill: paint.ink }, 'right');
  if (text !== null) page.text(text, { x: inset, y: bottom - text.height, fill: paint.ink });
  placeLogo(page, logo, right - logo.width, bottom - logo.height);
}

export const product: Layout = {
  id: 'product',
  version: 1,
  photo: 'required',
  texts: [
    { id: 'name', required: true, max: 60 },
    { id: 'price', required: false, max: 16 },
    { id: 'text', required: false, max: 110 },
  ],
  draw,
};
