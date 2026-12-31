type Part = readonly [value: number, unit: 'hour' | 'minute' | 'second'];

function joined(locale: string, parts: readonly Part[]): string {
  const texts = parts.map(([value, unit]) =>
    new Intl.NumberFormat(locale, {
      style: 'unit',
      unit,
      unitDisplay: 'short',
      maximumFractionDigits: 1,
    }).format(value),
  );
  return new Intl.ListFormat(locale, { type: 'unit', style: 'narrow' }).format(texts);
}

export function minutesText(locale: string, total: number): string {
  const parts: Part[] = [
    [Math.floor(total / 60), 'hour'],
    [total % 60, 'minute'],
  ];
  return joined(
    locale,
    parts.filter(([value]) => value !== 0),
  );
}

const MINUTE_MS = 60_000;

export function watchText(locale: string, ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return joined(locale, [[Math.min(ms / 1000, 59.9), 'second']]);
  if (seconds >= 3600) return minutesText(locale, Math.round(ms / MINUTE_MS));
  const parts: Part[] = [
    [Math.floor(seconds / 60), 'minute'],
    [seconds % 60, 'second'],
  ];
  return joined(
    locale,
    parts.filter(([value]) => value !== 0),
  );
}
