import { logoOn, placeLogo } from '../logo.ts';
import { overPhoto, type Page } from '../page.ts';
import type { Layout } from './layout.ts';

function draw(page: Page): void {
  const { safe, faces } = page;
  page.photo({ x: 0, y: 0, width: page.width, height: page.height });
  // The photo decides which logo is used, and the other one can need more room.
  const logos = [logoOn(page, page.paint), logoOn(page, page.turned)];
  const logo = {
    width: Math.max(...logos.map(({ width }) => width)),
    height: Math.max(...logos.map(({ height }) => height)),
  };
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
  const centred = (height: number) => safe.y + (topRow - height) / 2;
  const right = safe.x + safe.width;
  const topSolid = safe.y + topRow + page.px(16);
  const top = safe.y + safe.height - headline.height;
  const bottomSolid = page.height - top + page.px(16);
  const above = overPhoto(page, { from: 'top', solid: topSolid, clear: bottomSolid }, [
    { ...logo, x: safe.x, y: centred(logo.height) },
    ...(label === null
      ? []
      : [
          {
            x: right - label.width,
            y: centred(label.height),
            width: label.width,
            height: label.height,
          },
        ]),
  ]);
  const below = overPhoto(page, { from: 'bottom', solid: bottomSolid, clear: topSolid }, [
    { x: safe.x, y: top, width: headline.width, height: headline.height },
  ]);
  const placed = logoOn(page, above);
  placeLogo(page, placed, safe.x, centred(placed.height));
  if (label !== null) {
    page.text(label, { x: right, y: centred(label.height), fill: above.ink }, 'right');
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
