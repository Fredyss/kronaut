import { useLocale } from '../../base/locale/context.ts';

// A file goes at this time at the earliest. Once that is over and something still holds it up, such as an export, the
// day it can go is today.
export function useClearingDay() {
  const { locale } = useLocale();
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  return (iso: string) => format.format(Math.max(Date.parse(iso), Date.now()));
}
