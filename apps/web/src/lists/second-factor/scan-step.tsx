import { Button } from '@kronaut/ui';
import { type FormEvent, useState } from 'react';
import { detailCodes, errorCode } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as shell } from '../../base/locale/i18n.ts';
import { m } from '../../i18n/settings.ts';
import { CodeField } from '../../records/auth/code-field.tsx';
import { QrCode } from './qr-code.tsx';
import { type StartedSetup, useConfirm } from './requests.ts';

interface ScanStepProps {
  readonly started: StartedSetup;
  onCodes(codes: readonly string[]): void;
  onExpired(): void;
}

function codeProblem(error: unknown): string | undefined {
  if (error === null) return undefined;
  if (detailCodes(error).includes('incorrect')) return shell.login_code_incorrect();
  return apiErrorMessage(errorCode(error));
}

export function ScanStep({ started, onCodes, onExpired }: ScanStepProps) {
  const [code, setCode] = useState('');
  const confirm = useConfirm(onCodes);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (confirm.isPending || code.trim() === '') return;
    confirm.mutate(
      { setup: started.setup, code },
      {
        onError: (error) => {
          setCode('');
          if (detailCodes(error).includes('setup_expired')) onExpired();
        },
      },
    );
  };
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      <p className="text-sm">{m.factor_scan()}</p>
      <QrCode text={started.uri} label={m.factor_qr_label()} />
      <a href={started.uri} className="text-sm underline underline-offset-4 sm:hidden">
        {m.factor_open_app()}
      </a>
      <div className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground">{m.factor_secret_label()}</span>
        <code className="select-all break-all font-mono">{started.secret}</code>
      </div>
      <CodeField value={code} error={codeProblem(confirm.error)} onChange={setCode} />
      <Button type="submit" disabled={confirm.isPending || code.trim() === ''}>
        {m.factor_turn_on()}
      </Button>
    </form>
  );
}
