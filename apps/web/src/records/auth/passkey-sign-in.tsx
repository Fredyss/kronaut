import { authLoginPasskey, authLoginPasskeyOptions } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useMutation } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorCode } from '../../base/api/errors.ts';
import { m } from '../../base/locale/i18n.ts';

// A closed browser window, an unknown passkey and a refused one look the same on purpose.
export function PasskeySignIn({ onSignedIn }: { onSignedIn(): Promise<void> }) {
  const client = useApiClient();
  const signIn = useMutation({
    gcTime: 0,
    mutationFn: async () => {
      const { askForPasskey } = await import('./passkey-browser.ts');
      const { data } = await authLoginPasskeyOptions({ client });
      const passkey = await askForPasskey(data.options);
      await authLoginPasskey({ client, body: { passkey } });
    },
    meta: { authAttempt: true },
    onSuccess: onSignedIn,
  });
  return (
    <div className="flex flex-col gap-3">
      {signIn.error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {errorCode(signIn.error) === 'rate_limited'
            ? m.error_rate_limited()
            : m.login_passkey_failed()}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        aria-disabled={signIn.isPending}
        onClick={() => {
          if (!signIn.isPending) signIn.mutate();
        }}
      >
        {m.login_passkey()}
      </Button>
    </div>
  );
}
