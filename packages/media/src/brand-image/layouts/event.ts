import { logoOn, placeLogo } from '../logo.ts';
import type { Page } from '../page.ts';
import type { Layout } from './layout.ts';

function details(page: Page, columnWidth: number, logoWidth: number): number {
  const { safe, faces, paint } = page;
  const width = columnWidth - logoWidth - page.px(48);
  const place = page.required('place', {
    face: faces.strong,
    sizes: page.steps(38, 34),
    width,
    height: page.px(110),
  });
  const time = page.optional('time', {
    face: faces.text,
    sizes: page.steps(38, 34),
    width,
    height: page.px(60),
  });
  const gap = time === null ? 0 : page.px(16);
  const right = safe.x + columnWidth;
  const bottom = safe.y + safe.height;
  const height = place.height + gap + (time?.height ?? 0);
  page.text(place, { x: right, y: bottom - height, fill: paint.ink }, 'right');
  if (time !== null) {
    page.text(time, { x: right, y: bottom - time.height, fill: paint.ink }, 'right');
  }
  return height;
}

function draw(page: Page): void {
  const { safe, faces, paint } = page;
  const beside = page.hasPhoto && page.width > page.height;
  const between = page.hasPhoto && !beside;
  const width = beside ? Math.round(safe.width * 0.54) : safe.width;
  const date = page.required('date', {
    face: faces.heading,
    sizes: page.fill(640, 110),
    width,
    height: safe.height * (between ? 0.26 : 0.42),
  });
  page.text(date, { x: safe.x, y: safe.y, fill: paint.mark });
  const logo = logoOn(page, paint);
  const bottom = safe.y + safe.height;
  placeLogo(page, logo, safe.x, bottom - logo.height);
  const foot = Math.max(details(page, width, logo.width), logo.height);
  const top = safe.y + date.height + page.px(56);
  const title = page.required('title', {
    face: faces.heading,
    sizes: page.steps(170, 153, 138, 124, 112, 101, 91, 82, 74, 66, 60),
    width,
    height: between ? safe.height * 0.2 : bottom - foot - page.px(56) - top,
  });
  page.text(title, { x: safe.x, y: top, fill: paint.ink });
  if (beside) {
    const x = safe.x + width + page.margin;
    page.photo({ x, y: 0, width: page.width - x, height: page.height });
  }
  if (between) {
    const y = Math.round(top + title.height + page.px(56));
    const height = Math.round(bottom - foot - page.px(56) - y);
    page.photo({ x: 0, y, width: page.width, height });
  }
}

export const event: Layout = {
  id: 'event',
  version: 1,
  photo: 'optional',
  texts: [
    { id: 'date', required: true, max: 14 },
    { id: 'title', required: true, max: 70 },
    { id: 'place', required: true, max: 60 },
    { id: 'time', required: false, max: 40 },
  ],
  draw,
};
