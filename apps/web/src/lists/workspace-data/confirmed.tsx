import { m as settingsText } from '../../i18n/settings.ts';
import { PasswordDialog } from '../../records/auth/password-dialog.tsx';
import { useReauthenticate } from '../../records/auth/reauthenticate.ts';

interface ConfirmedProps {
  readonly body?: string;
  onConfirmed(): void;
  onClose(): void;
}

export function Confirmed({ body, onConfirmed, onClose }: ConfirmedProps) {
  const reauth = useReauthenticate();
  return (
    <PasswordDialog
      body={body ?? settingsText.settings_workspace_data_password()}
      pending={reauth.isPending}
      failed={reauth.error !== null}
      onConfirm={(proof) => reauth.mutate(proof, { onSuccess: onConfirmed })}
      onClose={onClose}
    />
  );
}
