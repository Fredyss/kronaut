import { Select } from '@kronaut/ui';
import { useLocale } from '../../../../base/locale/context.ts';
import { minutesText } from '../../../../base/locale/minutes.ts';
import { m as composeText } from '../../../../i18n/compose.ts';

const CHOICES = [1, 5, 10, 15, 30, 60, 120, 180, 240, 360, 480, 720, 1440];

interface DelaySelectProps {
  readonly label: string;
  readonly value: number | null;
  readonly pending: boolean;
  onChange(delayMinutes: number | null): void;
}

export default function DelaySelect({ label, value, pending, onChange }: DelaySelectProps) {
  const { locale } = useLocale();
  const choices =
    value === null || CHOICES.includes(value)
      ? CHOICES
      : [...CHOICES, value].toSorted((a, b) => a - b);
  return (
    <Select
      aria-label={label}
      className="h-8 w-fit max-w-full"
      disabled={pending}
      value={value ?? ''}
      onChange={({ target }) => onChange(target.value === '' ? null : Number(target.value))}
    >
      <option value="">{composeText.compose_delay_none()}</option>
      {choices.map((minutes) => (
        <option key={minutes} value={minutes}>
          {composeText.compose_delay_after({ time: minutesText(locale, minutes) })}
        </option>
      ))}
    </Select>
  );
}
