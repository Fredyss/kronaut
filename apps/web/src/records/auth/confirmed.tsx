import { PasswordDialog } from './password-dialog.tsx';
import { useReauthenticate } from './reauthenticate.ts';

interface ConfirmedProps {
  readonly body: string;
  onConfirmed(): void;
  onClose(): void;
}

export function Confirmed({ body, onConfirmed, onClose }: ConfirmedProps) {
  const reauth = useReauthenticate();
  return (
    <PasswordDialog
      body={body}
      pending={reauth.isPending}
      failed={reauth.error !== null}
      onConfirm={(proof) => reauth.mutate(proof, { onSuccess: onConfirmed })}
      onClose={onClose}
    />
  );
}
