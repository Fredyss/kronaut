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

// A language can be picked once its texts are there. It builds the page again at once then, and not under a later press.
// While another page is loading texts of its own, a pick is saved all the same, and shows with a page opened later.
export function LocaleSelect({ saved, ...props }: LocaleSelectProps) {
  const { locale, choose } = useLocale();
  const [, tell] = useReducer((count: number) => count + 1, 0);
  // After every render, because a page that starts to load brings texts of its own. One that failed is tried again when
  // the person comes to the list.
  useEffect(() => {
    for (const option of locales) {
      if (!isLoaded(option)) loadLocale(option).then(tell, () => undefined);
    }
  });
  return (
    <Select
      {...props}
      value={saved ?? locale}
      onFocus={() => tell()}
      onChange={(event) => {
        const next = event.currentTarget.value;
        if (isLocale(next)) choose(next);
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
