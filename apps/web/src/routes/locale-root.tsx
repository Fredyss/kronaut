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

// The page that is shown, not the one that is loading, by its route: the next post in the same page is no new page. An
// address that doesn't exist is one, although it has the route of the page above it. A store and not a state, because
// the router shows a page in a transition: a state that is set in one could wait until long after the page is there.
function useShownPage(router: AppRouter): string | undefined {
  const page = useRef<string>(undefined);
  return useSyncExternalStore(
    (tell) =>
      router.subscribe('onLoad', ({ toLocation }) => {
        const last = router.state.matches.at(-1);
        page.current = `${last?.routeId} ${last?.pathname === toLocation.pathname}`;
        tell();
      }),
    () => page.current,
  );
}

// A new language builds the page again, so what is open on it is gone. Only a language that the person picks here does
// that. One from another tab, or the way back when the picked one can't be saved, comes with the next page.
export function LocaleRoot({ router, client }: LocaleRootProps) {
  const { wanted, choose } = useLocaleChoice(client);
  const page = useShownPage(router);
  const [locale, setLocale] = useState(isLoaded(wanted) ? wanted : null);
  const [first] = useState(wanted);
  const [shown, setShown] = useState(page);
  if (shown !== page) {
    setShown(page);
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
