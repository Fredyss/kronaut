import { event } from './event.ts';
import { headline } from './headline.ts';
import type { Layout } from './layout.ts';
import { list } from './list.ts';
import { number } from './number.ts';
import { photo } from './photo.ts';
import { product } from './product.ts';
import { quote } from './quote.ts';

export const LAYOUTS: readonly Layout[] = [headline, photo, quote, event, number, list, product];

export function layoutById(id: string): Layout | undefined {
  return LAYOUTS.find((layout) => layout.id === id);
}
