import { Button, type ButtonProps, Input, Label } from '@kronaut/ui';
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { CodeField } from '../../records/auth/code-field.tsx';
import { useTotpState } from '../../records/auth/second-factor.ts';
import type { FactorProof } from './requests.ts';

interface ProofFormProps {
  readonly submitLabel: string;
  readonly tone?: ButtonProps['variant'];
  readonly pending: boolean;
  readonly problem: string | null;
  readonly children?: ReactNode;
  onSubmit(proof: FactorProof): void;
  onCancel(): void;
}

export function ProofForm(props: ProofFormProps) {
  const { submitLabel, tone, pending, problem, children, onSubmit, onCancel } = props;
  const off = useTotpState() === 'off';
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const id = useId();
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pending) onSubmit({ password, code });
  };
  return (
    <form className="flex max-w-sm flex-col gap-4" onSubmit={submit}>
      {children}
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{m.login_password()}</Label>
        <Input
          ref={first}
          id={id}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      </div>
      <CodeField value={code} onChange={setCode} />
      {off ? <p className="text-sm">{m.login_code_app_off_session()}</p> : null}
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="sm"
          variant={tone}
          disabled={pending || password === '' || code.trim() === ''}
        >
          {submitLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {m.inbox_cancel()}
        </Button>
      </div>
    </form>
  );
}
