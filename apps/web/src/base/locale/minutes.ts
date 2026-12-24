export function minutesText(locale: string, total: number): string {
  const part = (value: number, unit: 'hour' | 'minute') =>
    new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const parts = [
    ...(hours === 0 ? [] : [part(hours, 'hour')]),
    ...(minutes === 0 ? [] : [part(minutes, 'minute')]),
  ];
  return new Intl.ListFormat(locale, { type: 'unit', style: 'narrow' }).format(parts);
}
