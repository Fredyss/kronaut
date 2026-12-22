import { cn } from '@kronaut/ui';
import { useLocale } from '../../../base/locale/context.ts';

export function Avatar({ name, className }: { readonly name: string; readonly className: string }) {
  const { locale } = useLocale();
  const [first] = new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(name.trim());
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-[13px] text-primary-foreground',
        className,
      )}
    >
      {first?.segment.toLocaleUpperCase(locale) ?? '?'}
    </span>
  );
}
