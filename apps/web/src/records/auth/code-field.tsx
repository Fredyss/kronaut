import { Input, Label } from '@kronaut/ui';
import { type RefObject, useId } from 'react';
import { m } from '../../base/locale/i18n.ts';

interface CodeFieldProps {
  readonly value: string;
  readonly recovery?: boolean;
  readonly error?: string | undefined;
  readonly inputRef?: RefObject<HTMLInputElement | null>;
  onChange(value: string): void;
}

const APP_INPUT = { inputMode: 'numeric', autoComplete: 'one-time-code' } as const;
const RECOVERY_INPUT = { autoComplete: 'off', autoCapitalize: 'characters' } as const;

export function CodeField({ value, recovery = false, error, inputRef, onChange }: CodeFieldProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{recovery ? m.login_code_recovery_label() : m.login_code_label()}</Label>
      <Input
        ref={inputRef}
        id={id}
        required
        spellCheck={false}
        maxLength={64}
        {...(recovery ? RECOVERY_INPUT : APP_INPUT)}
        value={value}
        aria-invalid={error !== undefined}
        aria-describedby={error === undefined ? undefined : `${id}-error`}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error === undefined ? null : (
        <p id={`${id}-error`} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
