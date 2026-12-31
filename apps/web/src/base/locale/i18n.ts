import type * as en from '@kronaut/i18n/messages/en';
import { baseLocale, isLocale, type Locale, locales } from '@kronaut/i18n/runtime';

export { baseLocale, isLocale, type Locale, locales };

type Catalog = typeof en;

// Paraglide's per-locale modules type `inputs` as required even for messages that take none.
export type MessagesOf<C> = {
  readonly [K in keyof C]: C[K] extends (inputs: infer I) => infer R
    ? Partial<I> extends I
      ? (inputs?: I) => R
      : (inputs: I) => R
    : never;
};

export type Messages = MessagesOf<Catalog>;

export interface RouteCatalogs {
  readonly has: (locale: Locale) => boolean;
  readonly load: (locale: Locale) => Promise<void>;
  readonly apply: (locale: Locale) => void;
}

const messages = (catalog: Catalog): Messages => catalog as Messages;

const english = messages(await import('@kronaut/i18n/messages/en'));
const catalogs = new Map<Locale, Messages>([[baseLocale, english]]);
const routeCatalogs = new Set<RouteCatalogs>();
let active: Locale = baseLocale;
let coming: Locale = baseLocale;

export let m: Messages = english;

function importCatalog(locale: Locale): Promise<Messages> {
  switch (locale) {
    case 'sk':
      return import('@kronaut/i18n/messages/sk').then(messages);
    case 'cs':
      return import('@kronaut/i18n/messages/cs').then(messages);
    default:
      return Promise.resolve(english);
  }
}

export function isLoaded(locale: Locale): boolean {
  return catalogs.has(locale) && [...routeCatalogs].every((group) => group.has(locale));
}

export async function loadLocale(locale: Locale): Promise<void> {
  if (!catalogs.has(locale)) catalogs.set(locale, await importCatalog(locale));
  await Promise.all([...routeCatalogs].map((group) => group.load(locale)));
}

// For the language of the account: the page that is loading can turn to it, so its own texts are waited for too.
export function loadNextLocale(locale: Locale): Promise<void> {
  coming = locale;
  return loadLocale(locale);
}

// The page needs only the language it is in. Without another one, that one just counts as not loaded.
export async function registerRouteCatalogs(group: RouteCatalogs): Promise<void> {
  let tried: Locale | undefined;
  while (tried !== coming || !group.has(active)) {
    tried = coming;
    await Promise.all([group.load(active), group.load(tried).catch(() => undefined)]);
  }
  routeCatalogs.add(group);
  group.apply(active);
  for (const locale of catalogs.keys()) group.load(locale).catch(() => undefined);
}

export function applyLocale(locale: Locale): void {
  const catalog = catalogs.get(locale);
  if (catalog === undefined || !isLoaded(locale)) throw new Error(`locale ${locale} is not loaded`);
  m = catalog;
  active = locale;
  for (const group of routeCatalogs) group.apply(locale);
}

export function localeName(locale: Locale): string {
  switch (locale) {
    case 'sk':
      return m.locale_sk();
    case 'cs':
      return m.locale_cs();
    default:
      return m.locale_en();
  }
}
