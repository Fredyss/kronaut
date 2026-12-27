import type { Layout } from './layouts/layout.ts';
import { LayoutError } from './page.ts';

// Characters that draw nothing could leave a text blank or hide words from the person who approves it.
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Co}\p{Default_Ignorable_Code_Point}]/gu;

// One line of plain text each: a layout decides where lines break.
export function plainTexts(
  layout: Layout,
  given: Readonly<Record<string, string>>,
): Record<string, string> {
  const known = new Set(layout.texts.map((text) => text.id));
  const unknown = Object.keys(given).find((id) => !known.has(id));
  if (unknown !== undefined) throw new LayoutError({ kind: 'text_unknown', textId: unknown });
  const texts: Record<string, string> = {};
  for (const { id, required, max } of layout.texts) {
    const text = (given[id] ?? '')
      .replaceAll('\uFEFF', '')
      .replace(/[\s\u0085]+/gu, ' ')
      .replace(INVISIBLE, '')
      .replace(/ +/gu, ' ')
      .normalize('NFC')
      .trim();
    if (text === '') {
      if (required) throw new LayoutError({ kind: 'text_missing', textId: id });
      continue;
    }
    if ([...text].length > max) {
      throw new LayoutError({ kind: 'text_too_long', textId: id, fits: max });
    }
    texts[id] = text;
  }
  return texts;
}
