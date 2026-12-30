import { createContext, useContext } from 'react';
import type { Locale } from './i18n.ts';

export interface LocaleState {
  // What the page is in. `wanted` is what is saved: it can come from another tab, and shows with the next page.
  readonly locale: Locale;
  readonly wanted?: Locale;
  // Only for a language that is loaded, because the page is built again in it at once.
  choose(locale: Locale): void;
}

export const LocaleContext = createContext<LocaleState | null>(null);

export function useLocale(): LocaleState {
  const state = useContext(LocaleContext);
  if (state === null) throw new Error('useLocale needs a LocaleContext provider');
  return state;
}
