import { m } from '../../base/locale/i18n.ts';

interface ValueProps {
  readonly value: number | null;
  readonly format: (value: number) => string;
}

export function Value({ value, format }: ValueProps) {
  if (value !== null) return <>{format(value)}</>;
  return (
    <>
      <span aria-hidden="true">{m.analytics_missing()}</span>
      <span className="sr-only">{m.analytics_not_reported()}</span>
    </>
  );
}
