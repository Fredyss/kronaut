import { logoOn, placeLogo } from '../logo.ts';
import { overPhoto, type Page } from '../page.ts';
import type { Layout } from './layout.ts';

function draw(page: Page): void {
  const { safe, faces } = page;
  page.photo({ x: 0, y: 0, width: page.width, height: page.height });
  const logo = logoOn(page, page.paint);
  const label = page.optional('label', {
    face: faces.strong,
    sizes: page.steps(36, 32),
    width: safe.width - logo.width - page.px(60),
    height: page.px(90),
  });
  const headline = page.required('headline', {
    face: faces.heading,
    sizes: page.steps(330, 300, 272, 247, 225, 204, 186, 169, 153, 139, 127, 115, 105, 95, 86, 78),
    width: safe.width,
    height: safe.height * (page.wide ? 0.62 : 0.5),
  });
  const topRow = Math.max(logo.height, label?.height ?? 0);
  const topSolid = safe.y + topRow + page.px(16);
  const right = safe.x + safe.width;
  const above = overPhoto(page, 'top', topSolid, [
    { ...logo, x: safe.x, y: safe.y },
    ...(label === null
      ? []
      : [{ x: right - label.width, y: safe.y, width: label.width, height: label.height }]),
  ]);
  const top = safe.y + safe.height - headline.height;
  const below = overPhoto(page, 'bottom', page.height - top + page.px(16), [
    { ...safe, y: top, width: headline.width, height: headline.height },
  ]);
  placeLogo(page, logoOn(page, above), safe.x, safe.y + (topRow - logo.height) / 2);
  if (label !== null) {
    const y = safe.y + (topRow - label.height) / 2;
    page.text(label, { x: right, y, fill: above.ink }, 'right');
  }
  page.text(headline, { x: safe.x, y: top, fill: below.ink });
}

export const photo: Layout = {
  id: 'photo',
  version: 1,
  photo: 'required',
  fullPhoto: true,
  texts: [
    { id: 'headline', required: true, max: 90 },
    { id: 'label', required: false, max: 40 },
  ],
  draw,
};
