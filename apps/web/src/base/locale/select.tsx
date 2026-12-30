import { Select } from '@kronaut/ui';
import { useEffect, useReducer } from 'react';
import { useLocale } from './context.ts';
import { isLoaded, isLocale, type Locale, loadLocale, localeName, locales } from './i18n.ts';

interface LocaleSelectProps {
  readonly id: string;
  readonly 'aria-describedby'?: string;
  readonly disabled?: boolean;
  // What is saved in the account. It isn't always what the page is in.
  readonly saved?: Locale | undefined;
}

function load(tell: () => void): void {
  for (const option of locales) loadLocale(option).then(tell, () => undefined);
  tell();
}

// A language can be picked once its texts are there. It builds the page again at once then, and not under a later press.
export function LocaleSelect({ saved, ...props }: LocaleSelectProps) {
  const { locale, choose } = useLocale();
  const [, tell] = useReducer((count: number) => count + 1, 0);
  useEffect(() => load(tell), []);
  return (
    <Select
      {...props}
      value={saved ?? locale}
      onChange={(event) => {
        const next = event.currentTarget.value;
        if (!isLocale(next)) return;
        // Another page can have started to load meanwhile, with texts of its own.
        if (isLoaded(next)) choose(next);
        else load(tell);
      }}
    >
      {locales.map((option) => (
        <option key={option} value={option} lang={option} disabled={!isLoaded(option)}>
          {localeName(option)}
        </option>
      ))}
    </Select>
  );
}
