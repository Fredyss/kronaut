import { type AuthLoginResponse, authLoginCode } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, isUnauthenticated } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { CodeField } from './code-field.tsx';
import { PasskeySignIn } from './passkey-sign-in.tsx';
import { passkeysWorkHere } from './passkey-support.ts';

export type CodeRequest = Extract<AuthLoginResponse, { status: 'code_required' }>;
type Method = Exclude<CodeRequest['methods'][number], 'passkey'>;

interface CodeStepProps {
  readonly request: CodeRequest;
  onSignedIn(): Promise<void>;
  onExpired(): void;
  onBack(): void;
}

function problemText(error: unknown, method: Method): string {
  if (detailCodes(error).includes('incorrect')) {
    return method === 'totp' ? m.login_code_incorrect() : m.login_code_recovery_incorrect();
  }
  return apiErrorMessage(errorCode(error));
}

function useCodeStep({ request, onSignedIn, onExpired }: CodeStepProps) {
  const client = useApiClient();
  const [methods, setMethods] = useState(() =>
    request.methods.filter((kind) => kind !== 'passkey'),
  );
  const [picked, setPicked] = useState<Method>('totp');
  const [code, setCode] = useState('');
  const method = methods.includes(picked) ? picked : methods[0];
  const send = useMutation({
    gcTime: 0,
    mutationFn: (body: { method: Method; code: string }) =>
      authLoginCode({ client, body: { challenge: request.challenge, ...body } }),
    meta: { authAttempt: true },
    onSuccess: onSignedIn,
    onError: (error, sent) => {
      setCode('');
      if (isUnauthenticated(error)) onExpired();
      if (detailCodes(error).includes('switched_off')) {
        setMethods((current) => current.filter((kind) => kind !== sent.method));
        send.reset();
      }
    },
  });
  const pick = (next: Method) => {
    setPicked(next);
    setCode('');
    send.reset();
  };
  const appOff = request.appOff || (request.methods.includes('totp') && !methods.includes('totp'));
  const passkey = request.methods.includes('passkey') && passkeysWorkHere();
  return { methods, method, passkey, appOff, code, setCode, send, pick };
}

function hintFor(method: Method, appOff: boolean): string {
  if (method === 'totp') return m.login_code_app_hint();
  return appOff ? m.login_code_app_off() : m.login_code_recovery_hint();
}

export function CodeStep(props: CodeStepProps) {
  const { methods, method, passkey, appOff, code, setCode, send, pick } = useCodeStep(props);
  const input = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => input.current?.focus(), [method, send.error]);
  const back = (
    <Button type="button" variant="ghost" onClick={props.onBack}>
      {m.login_code_back()}
    </Button>
  );
  if (method === undefined) {
    return (
      <div className="flex flex-col gap-5">
        <p role="alert" className="text-sm">
          {passkey ? m.login_code_passkey_only() : m.login_code_none()}
        </p>
        {passkey ? <PasskeySignIn onSignedIn={props.onSignedIn} /> : null}
        {back}
      </div>
    );
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code.trim() !== '' && !send.isPending) send.mutate({ method, code });
  };
  const other = methods.find((kind) => kind !== method);
  const form = (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      <p className="text-muted-foreground text-sm">{hintFor(method, appOff)}</p>
      <CodeField
        key={method}
        inputRef={input}
        recovery={method === 'recovery_code'}
        value={code}
        error={send.error === null ? undefined : problemText(send.error, method)}
        onChange={setCode}
      />
      <Button type="submit" disabled={send.isPending}>
        {send.isPending ? m.login_submitting() : m.login_submit()}
      </Button>
      {other === undefined ? null : (
        <Button type="button" variant="outline" onClick={() => pick(other)}>
          {other === 'totp' ? m.login_code_use_app() : m.login_code_use_recovery()}
        </Button>
      )}
      {back}
    </form>
  );
  if (!passkey) return form;
  return (
    <div className="flex flex-col gap-5">
      <PasskeySignIn onSignedIn={props.onSignedIn} />
      <p className="text-center text-muted-foreground text-sm">{m.login_or()}</p>
      {form}
    </div>
  );
}
