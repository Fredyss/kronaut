import { SettingsCard, SettingsRow } from '@kronaut/ui';
import { useBytesFormat } from '../../base/locale/bytes-format.ts';
import { m as workspaceText } from '../../i18n/workspace.ts';
import { useClearingDay } from '../../records/media/clearing-day.ts';
import type { Amount, Clearing } from './clearing.ts';

export function useAmount(): (amount: Amount) => string {
  const size = useBytesFormat();
  return ({ count, bytes }) =>
    count === 0
      ? workspaceText.storage_amount_none()
      : workspaceText.storage_amount({ count, size: size(bytes) });
}

// The server starts the wait of a video once an hour, so right after a change there is no date yet.
function NextDeletion({ on, waits }: { readonly on: string | null; readonly waits: boolean }) {
  const day = useClearingDay();
  const none = waits ? workspaceText.storage_next_soon() : workspaceText.storage_next_none();
  return (
    <SettingsRow label={workspaceText.storage_next()}>
      {on === null ? none : workspaceText.storage_next_on({ date: day(on) })}
    </SettingsRow>
  );
}

export function FilesCard({ clearing }: { readonly clearing: Clearing }) {
  const amount = useAmount();
  const { stored, clearable, clearAfterDays, needsConfirmation, nextClearsOn } = clearing;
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
        <NextDeletion on={nextClearsOn} waits={clearable.count > 0} />
      )}
    </SettingsCard>
  );
}
