import type { Client } from '@kronaut/sdk';
import { RouterProvider } from '@tanstack/react-router';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AppRouter } from '../app.tsx';
import { useLocaleChoice } from '../base/api/locale-choice.ts';
import { LocaleContext } from '../base/locale/context.ts';
import { applyLocale, baseLocale, isLoaded, type Locale, loadLocale } from '../base/locale/i18n.ts';

interface LocaleRootProps {
  readonly router: AppRouter;
  readonly client: Client;
}

// The path of the page that is shown, not of the one that is loading. A store and not a state, because the router shows
// a page in a transition: a state that is set in one could wait until long after the page is there.
function useShownPath(router: AppRouter): string | undefined {
  const path = useRef<string>(undefined);
  return useSyncExternalStore(
    (tell) =>
      router.subscribe('onLoad', ({ toLocation }) => {
        path.current = toLocation.pathname;
        tell();
      }),
    () => path.current,
  );
}

// A new language builds the page again, so what is open on it is gone. Only a language that the person picks here does
// that. One from another tab, or the way back when the picked one can't be saved, comes with the next page.
export function LocaleRoot({ router, client }: LocaleRootProps) {
  const { wanted, choose } = useLocaleChoice(client);
  const path = useShownPath(router);
  const [locale, setLocale] = useState(isLoaded(wanted) ? wanted : null);
  const [first] = useState(wanted);
  const [shown, setShown] = useState(path);
  if (shown !== path) {
    setShown(path);
    // The router loads the language of the account before it shows a page. If it couldn't, the page keeps the old one.
    if (isLoaded(wanted)) setLocale(wanted);
  }
  useEffect(() => {
    if (isLoaded(first)) return;
    loadLocale(first).then(
      () => setLocale(first),
      () => setLocale(baseLocale),
    );
  }, [first]);
  useEffect(() => {
    if (locale !== null) document.documentElement.lang = locale;
  }, [locale]);
  if (locale === null) return null;
  applyLocale(locale);
  const pick = (next: Locale) => {
    if (isLoaded(next)) setLocale(next);
    choose(next);
  };
  return (
    <LocaleContext value={{ locale, wanted, choose: pick }}>
      <RouterProvider key={locale} router={router} />
    </LocaleContext>
  );
}
