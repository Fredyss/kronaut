import { SettingsCard, SettingsRow } from '@kronaut/ui';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useClearingDay } from '../../records/media/clearing-day.ts';
import { useAmount } from './amount.ts';
import type { Clearing } from './clearing.ts';

// The server starts the wait of a video once an hour, so right after a change there is no date yet.
function useNextText({ clearable, nextClearsOn: on, publishingPaused }: Clearing): string {
  const day = useClearingDay();
  if (clearable.count === 0) return workspaceText.storage_next_none();
  if (publishingPaused) return workspaceText.storage_next_paused();
  if (on === null) return workspaceText.storage_next_soon();
  return workspaceText.storage_next_on({ date: day(on) });
}

export function FilesCard({ clearing }: { readonly clearing: Clearing }) {
  const amount = useAmount();
  const next = useNextText(clearing);
  const { stored, clearable, clearAfterDays, needsConfirmation } = clearing;
  return (
    <SettingsCard title={workspaceText.storage_files_title()}>
      <SettingsRow label={workspaceText.storage_stored()}>{amount(stored)}</SettingsRow>
      <SettingsRow
        label={workspaceText.storage_clearable()}
        description={workspaceText.storage_clearable_hint()}
      >
        {amount(clearable)}
      </SettingsRow>
      {clearAfterDays === null || needsConfirmation ? null : (
        <SettingsRow label={workspaceText.storage_next()}>{next}</SettingsRow>
      )}
    </SettingsCard>
  );
}
