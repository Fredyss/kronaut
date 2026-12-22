import { Label, Textarea } from '@kronaut/ui';
import { useId } from 'react';
import { MAX_ALT_TEXT } from './media.ts';

interface AltFieldProps {
  readonly label: string;
  readonly hint: string;
  readonly value: string;
  readonly disabled: boolean;
  onChange(value: string): void;
}

export function AltField({ label, hint, value, disabled, onChange }: AltFieldProps) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        value={value}
        maxLength={MAX_ALT_TEXT}
        disabled={disabled}
        rows={1}
        placeholder={hint}
        className="field-sizing-content max-h-40 resize-none"
        aria-describedby={hintId}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p id={hintId} className="sr-only">
        {hint}
      </p>
    </div>
  );
}

interface AiFieldProps {
  readonly label: string;
  readonly hint: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  onChange(value: boolean): void;
}

export function AiField({ label, hint, checked, disabled, onChange }: AiFieldProps) {
  const hintId = useId();
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-describedby={hintId}
          onChange={(event) => onChange(event.currentTarget.checked)}
          className="size-4 accent-primary"
        />
        {label}
      </label>
      <p id={hintId} className="pl-6 text-muted-foreground text-xs">
        {hint}
      </p>
    </div>
  );
}
