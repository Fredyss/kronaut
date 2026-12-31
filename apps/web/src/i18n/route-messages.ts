import {
  baseLocale,
  type Locale,
  type MessagesOf,
  registerRouteCatalogs,
} from '../base/locale/i18n.ts';

type Say = (...inputs: readonly unknown[]) => string;

type Importers<C> = Readonly<Record<Exclude<Locale, typeof baseLocale>, () => Promise<C>>>;

export async function routeMessages<C extends object>(
  english: C,
  importers: Importers<C>,
): Promise<MessagesOf<C>> {
  const catalogs = new Map<Locale, C>([[baseLocale, english]]);
  let current: C = english;
  const say =
    (key: string): Say =>
    (...inputs) =>
      (current as Record<string, Say>)[key]?.(...inputs) ?? key;
  // A page can hold on to a message while it loads, before the language of the account is known. So each asks for the
  // current one when it is called.
  const asking = Object.fromEntries(Object.keys(english).map((key) => [key, say(key)]));
  const live: C = Object.assign({ ...english }, asking);
  await registerRouteCatalogs({
    has: (locale) => catalogs.has(locale),
    load: async (locale) => {
      if (locale === baseLocale || catalogs.has(locale)) return;
      catalogs.set(locale, await importers[locale]());
    },
    apply: (locale) => {
      current = catalogs.get(locale) ?? current;
    },
  });
  return live as MessagesOf<C>;
}
