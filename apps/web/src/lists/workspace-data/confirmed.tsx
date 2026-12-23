import { m as settingsText } from '../../i18n/settings.ts';
import { PasswordDialog } from '../../records/auth/password-dialog.tsx';
import { useReauthenticate } from '../../records/auth/reauthenticate.ts';

interface ConfirmedProps {
  onConfirmed(): void;
  onClose(): void;
}

export function Confirmed({ onConfirmed, onClose }: ConfirmedProps) {
  const reauth = useReauthenticate();
  return (
    <PasswordDialog
      body={settingsText.settings_workspace_data_password()}
      pending={reauth.isPending}
      failed={reauth.error !== null}
      onConfirm={(proof) => reauth.mutate(proof, { onSuccess: onConfirmed })}
      onClose={onClose}
    />
  );
}
