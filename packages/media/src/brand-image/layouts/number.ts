import { logoOn, placeLogo } from '../logo.ts';
import type { Page } from '../page.ts';
import type { Layout } from './layout.ts';

function draw(page: Page): void {
  const { safe, faces, paint } = page;
  const logo = logoOn(page, paint);
  placeLogo(page, logo, safe.x + safe.width - logo.width, safe.y);
  const text = page.required('text', {
    face: faces.heading,
    sizes: page.steps(92, 83, 75, 67, 60, 54, 48, 43),
    width: page.wide ? safe.width * 0.55 : safe.width - logo.width - page.px(56),
    height: safe.height * 0.42,
  });
  page.text(text, { x: safe.x, y: safe.y, fill: paint.ink });
  const source = page.optional('source', {
    face: faces.text,
    sizes: page.steps(30),
    width: safe.width,
    height: page.px(50),
  });
  const bottom = safe.y + safe.height;
  if (source !== null) page.text(source, { x: safe.x, y: bottom - source.height, fill: paint.ink });
  const foot = source === null ? 0 : source.height + page.px(56);
  const number = page.required('number', {
    face: faces.heading,
    sizes: page.fill(820, 150),
    width: safe.width,
    height: bottom - foot - safe.y - text.height - page.px(64),
  });
  page.text(number, { x: safe.x, y: bottom - foot - number.height, fill: paint.mark });
}

export const number: Layout = {
  id: 'number',
  version: 1,
  photo: 'none',
  texts: [
    { id: 'number', required: true, max: 10 },
    { id: 'text', required: true, max: 120 },
    { id: 'source', required: false, max: 70 },
  ],
  draw,
};
