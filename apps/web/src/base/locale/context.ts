import { createContext, useContext } from 'react';
import type { Locale } from './i18n.ts';

export interface LocaleState {
  // What the page is in. `wanted` is what is saved, or being saved: it can come from another tab, and shows with the next page.
  readonly locale: Locale;
  readonly wanted?: Locale;
  // Builds the page again at once. A language that isn't loaded comes with a page opened later.
  choose(locale: Locale): void;
}

export const LocaleContext = createContext<LocaleState | null>(null);

export function useLocale(): LocaleState {
  const state = useContext(LocaleContext);
  if (state === null) throw new Error('useLocale needs a LocaleContext provider');
  return state;
}
