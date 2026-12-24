import type { Op } from './page.ts';

const STOPS = 16;

export function veilSvg(op: Extract<Op, { readonly kind: 'veil' }>, id: string): string {
  const reach = 1 - op.solid / op.height;
  const stops = Array.from({ length: STOPS + 1 }, (_, index) => {
    const share = index / STOPS;
    const eased = share * share * (3 - 2 * share);
    const at = (reach * share).toFixed(4);
    return `<stop offset="${at}" stop-color="${op.fill}" stop-opacity="${(eased * op.opacity).toFixed(4)}"/>`;
  });
  stops.push(`<stop offset="1" stop-color="${op.fill}" stop-opacity="${op.edge.toFixed(4)}"/>`);
  const [y1, y2] = op.from === 'bottom' ? [0, 1] : [1, 0];
  return `<defs><linearGradient id="${id}" x1="0" y1="${y1}" x2="0" y2="${y2}">${stops.join('')}</linearGradient></defs><rect x="${op.x}" y="${op.y}" width="${op.width}" height="${op.height}" fill="url(#${id})"/>`;
}
