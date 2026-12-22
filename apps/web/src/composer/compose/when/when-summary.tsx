import { useLocale } from '../../../base/locale/context.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Freq } from './repeat.ts';
import type { WhenState } from './when.ts';

const REPEATS: Readonly<Record<Exclude<Freq, 'none'>, () => string>> = {
  daily: () => m.repeat_daily(),
  weekly: () => m.repeat_weekly(),
  monthly: () => m.repeat_monthly(),
};

function wallTime({ date, time }: WhenState, locale: string): string | null {
  const at = new Date(`${date}T${time}Z`);
  if (date === '' || time === '' || Number.isNaN(at.getTime())) return null;
  const thisYear = at.getUTCFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(thisYear ? {} : { year: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(at);
}

function outText(when: WhenState, locale: string): string | null {
  if (when.mode === 'instant') return wallTime(when, locale);
  return when.mode === 'queue' ? composeText.compose_out_queue() : composeText.compose_out_now();
}

interface WhenSummaryProps {
  readonly when: WhenState;
  readonly requesting: boolean;
  readonly freq: Freq;
  readonly stacked?: boolean;
}

export function WhenSummary({ when, requesting, freq, stacked = false }: WhenSummaryProps) {
  const { locale } = useLocale();
  if (when.mode === 'draft') return <>{composeText.compose_out_draft()}</>;
  const instant = when.mode === 'instant';
  if (requesting && !instant) return <>{composeText.compose_out_request_untimed()}</>;
  const text = outText(when, locale);
  const more = [when.tz, ...(freq === 'none' ? [] : [REPEATS[freq]()])].join(' · ');
  if (text === null) {
    return (
      <>
        {composeText.compose_out_unset()}
        <span className={stacked ? 'block text-xs' : undefined}> {more}</span>
      </>
    );
  }
  const label = requesting ? composeText.compose_out_request() : composeText.compose_out_label();
  return (
    <>
      {label} <b className="font-semibold text-foreground">{text}</b>
      {instant ? <span className={stacked ? 'block text-xs' : undefined}> {more}</span> : null}
    </>
  );
}
