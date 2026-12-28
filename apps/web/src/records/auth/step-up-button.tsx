import { Button } from '@kronaut/ui';
import type { Failure } from '../../base/api/write-failure.ts';
import { PasswordDialog } from './password-dialog.tsx';
import { useReauthenticate } from './reauthenticate.ts';

interface StepUpButtonProps {
  readonly label: string;
  readonly named: string;
  readonly write: {
    readonly isPending: boolean;
    readonly failure: Failure | null;
    mutate(): void;
    retry(): void;
    reset(): void;
  };
}

export function StepUpButton({ label, named, write }: StepUpButtonProps) {
  const reauth = useReauthenticate();
  const { failure } = write;
  const quiet = failure === null || failure.class === 'step-up' || failure.class === 'reauth';
  return (
    <>
      <Button
        type="button"
        size="sm"
        disabled={write.isPending}
        aria-label={named}
        onClick={() => write.mutate()}
      >
        {label}
      </Button>
      {quiet ? null : (
        <p role="alert" className="order-last basis-full text-destructive text-sm">
          {failure.text}
        </p>
      )}
      {failure?.class === 'step-up' ? (
        <PasswordDialog
          pending={reauth.isPending}
          error={reauth.error}
          onConfirm={(proof) =>
            reauth.mutate(proof, {
              onSuccess: () => {
                reauth.reset();
                write.retry();
              },
            })
          }
          onClose={() => {
            write.reset();
            reauth.reset();
          }}
        />
      ) : null}
    </>
  );
}
