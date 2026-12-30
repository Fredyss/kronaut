import type { Client } from '@kronaut/sdk';
import { RouterProvider } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import type { AppRouter } from '../app.tsx';
import { useLocaleChoice } from '../base/api/locale-choice.ts';
import { LocaleContext } from '../base/locale/context.ts';
import { applyLocale, baseLocale, isLoaded, type Locale, loadLocale } from '../base/locale/i18n.ts';
import { useHeld } from '../base/ui/use-stay.ts';

interface LocaleRootProps {
  readonly router: AppRouter;
  readonly client: Client;
}

export function LocaleRoot({ router, client }: LocaleRootProps) {
  const { wanted: chosen, choose } = useLocaleChoice(client);
  const [locale, setLocale] = useState<Locale | null>(null);
  // A language from another tab can arrive with any answer, and a new one builds the page again.
  // One that the person picks here doesn't wait for a text that is on the page already.
  const [picked, setPicked] = useState<Locale | null>(null);
  const hold = useHeld();
  const mustWait = hold !== null && !(hold === 'notice' && picked === chosen);
  const wanted = mustWait && locale !== null ? locale : chosen;
  if (locale !== wanted && isLoaded(wanted)) setLocale(wanted);
  // But it does for one that a change on its way can still bring.
  if (picked !== null && hold !== null && hold !== 'notice') setPicked(null);
  useEffect(() => {
    if (isLoaded(wanted)) return;
    let live = true;
    loadLocale(wanted).then(
      () => {
        if (live) setLocale(wanted);
      },
      () => {
        if (live) setLocale((current) => current ?? baseLocale);
      },
    );
    return () => {
      live = false;
    };
  }, [wanted]);
  useEffect(() => {
    if (locale !== null) document.documentElement.lang = locale;
  }, [locale]);
  if (locale === null) return null;
  applyLocale(locale);
  const pick = (next: Locale) => {
    setPicked(next);
    choose(next);
  };
  return (
    <LocaleContext value={{ locale, choose: pick }}>
      <RouterProvider key={locale} router={router} />
    </LocaleContext>
  );
}
