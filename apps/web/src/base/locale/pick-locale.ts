import { baseLocale, isLocale, type Locale } from './i18n.ts';

export function pickLocale(userLocale: string | undefined, languages: readonly string[]): Locale {
  if (userLocale !== undefined && isLocale(userLocale)) return userLocale;
  for (const tag of languages) {
    const primary = tag.split('-')[0]?.toLowerCase();
    if (primary !== undefined && isLocale(primary)) return primary;
  }
  return baseLocale;
}

export function browserLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages.length > 0 ? navigator.languages : [navigator.language];
}
