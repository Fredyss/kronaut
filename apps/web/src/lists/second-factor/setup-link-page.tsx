import { authSetupLinkOpen } from '@kronaut/sdk';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { FormEvent } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode } from '../../base/api/errors.ts';
import { startSession } from '../../base/api/session-watch.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/account.ts';
import { AuthLayout } from '../../records/auth/auth-layout.tsx';
import { useLinkToken } from '../../records/auth/link-token.ts';
import { ASK } from './factor-change.ts';

function openProblem(error: unknown): string {
  if (detailCodes(error).includes('incorrect')) return settingsText.factor_link_wrong_password();
  const code = errorCode(error);
  return code === 'invalid_request' ? m.reset_invalid_link() : apiErrorMessage(code);
}

function PasswordForm({ token }: { readonly token: string }) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const open = useMutation({
    ...ASK,
    mutationFn: async (password: string) => {
      await authSetupLinkOpen({ client, body: { token, password } });
    },
    meta: { authAttempt: true },
    onSuccess: async () => {
      startSession(queryClient);
      await navigate({ to: '/second-factor', replace: true });
    },
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (open.isPending) return;
    open.mutate(String(new FormData(event.currentTarget).get('password') ?? ''));
  };
  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      {open.error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {openProblem(open.error)}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="setup-link-password">{m.login_password()}</Label>
        <Input
          id="setup-link-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      <Button type="submit" disabled={open.isPending}>
        {settingsText.factor_continue()}
      </Button>
    </form>
  );
}

export function SetupLinkPage() {
  const token = useLinkToken();
  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{settingsText.factor_title()}</h1>
          </CardTitle>
          <CardDescription>{settingsText.factor_link_open_body()}</CardDescription>
        </CardHeader>
        <CardContent>
          {token === null ? (
            <p role="alert" className="text-destructive text-sm">
              {m.reset_missing_token()}
            </p>
          ) : (
            <PasswordForm key={token} token={token} />
          )}
        </CardContent>
      </Card>
    </AuthLayout>
  );
}
