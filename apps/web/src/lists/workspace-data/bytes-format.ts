import { useLocale } from '../../base/locale/context.ts';

const KILO = 1000;
const BYTE_UNITS = ['kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

export function useBytesFormat() {
  const { locale } = useLocale();
  return (bytes: number) => {
    let value = bytes / KILO;
    let step = 0;
    while (value >= KILO && step < BYTE_UNITS.length - 1) {
      value /= KILO;
      step++;
    }
    const unit = BYTE_UNITS[step] ?? 'kilobyte';
    const options = { style: 'unit', unit, maximumFractionDigits: 1 } as const;
    return new Intl.NumberFormat(locale, options).format(value);
  };
}
