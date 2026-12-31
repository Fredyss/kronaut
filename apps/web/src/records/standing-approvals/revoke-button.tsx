import { Button, ConfirmDelete } from '@kronaut/ui';
import { useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { useRevokeStanding } from './writes.ts';

interface RevokeStandingButtonProps {
  readonly workspaceId: string;
  readonly standingApprovalId: string;
  readonly label?: string | undefined;
  onRevoked?: (() => void) | undefined;
}

export function RevokeStandingButton({
  workspaceId,
  standingApprovalId,
  label,
  onRevoked,
}: RevokeStandingButtonProps) {
  const revoke = useRevokeStanding(workspaceId);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="wrap-anywhere h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-left"
        onClick={() => setAsking(true)}
      >
        {label ?? m.standing_revoke()}
      </Button>
      {asking ? (
        <ConfirmDelete
          title={m.standing_revoke_title()}
          body={m.standing_revoke_body()}
          keepLabel={m.standing_keep()}
          confirmLabel={m.standing_revoke_short()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            revoke.mutate(standingApprovalId, {
              onSuccess: () => onRevoked?.(),
              onSettled: () => setAsking(false),
            })
          }
        />
      ) : null}
    </>
  );
}
