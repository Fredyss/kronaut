import { focusNeighbour, SettingsCard } from '@kronaut/ui';
import { useRef } from 'react';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { StepUpButton } from '../../records/auth/step-up-button.tsx';
import { useConfirmClearing } from './clearing.ts';

export function RestoredCard({ workspaceId }: { readonly workspaceId: string }) {
  const row = useRef<HTMLDivElement>(null);
  const confirm = useConfirmClearing(workspaceId, () => focusNeighbour(row.current));
  const label = workspaceText.storage_restored_confirm();
  return (
    <div ref={row}>
      <SettingsCard
        title={workspaceText.storage_restored_title()}
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <StepUpButton
              label={label}
              named={label}
              body={workspaceText.storage_password()}
              write={confirm}
            />
          </div>
        }
      >
        <p className="px-6 py-4 text-sm">{workspaceText.storage_restored_body()}</p>
      </SettingsCard>
    </div>
  );
}
