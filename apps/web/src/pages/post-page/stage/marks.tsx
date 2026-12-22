import { useLocale } from '../../../base/locale/context.ts';

const HOUR_MS = 3_600_000;

export function PlayMark() {
  return (
    <svg viewBox="0 0 10 12" fill="currentColor" aria-hidden="true" className="h-3 w-2.5 shrink-0">
      <path d="M0 0v12l10-6z" />
    </svg>
  );
}

export function Duration({ ms }: { readonly ms: number | null }) {
  const { locale } = useLocale();
  if (ms === null) return null;
  const format = new Intl.DateTimeFormat(locale, {
    ...(ms < HOUR_MS ? {} : { hour: 'numeric', hourCycle: 'h23' }),
    minute: 'numeric',
    second: '2-digit',
    timeZone: 'UTC',
  });
  const text = format.format(Math.round(ms / 1000) * 1000).replace(/^0(?=\d:)/, '');
  return <span className="tabular-nums">{text}</span>;
}
