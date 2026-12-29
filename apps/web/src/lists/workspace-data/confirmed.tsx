import { m as workspaceText } from '../../i18n/workspace.ts';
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
      body={body ?? workspaceText.workspace_data_password()}
      pending={reauth.isPending}
      error={reauth.error}
      onConfirm={(proof) => reauth.mutate(proof, { onSuccess: onConfirmed })}
      onClose={onClose}
    />
  );
}
