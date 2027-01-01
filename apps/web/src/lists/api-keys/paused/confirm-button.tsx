import { m as integrationsText } from '../../../i18n/integrations.ts';
import { StepUpButton } from '../../../records/auth/step-up-button.tsx';
import { type PausedItem, useConfirmPaused } from './writes.ts';

interface ConfirmPausedProps {
  readonly workspaceId: string;
  readonly item: PausedItem;
  readonly name: string;
}

export function ConfirmPaused({ workspaceId, item, name }: ConfirmPausedProps) {
  return (
    <StepUpButton
      label={integrationsText.integrations_paused_confirm()}
      named={integrationsText.integrations_paused_confirm_named({ name })}
      body={integrationsText.integrations_paused_password()}
      write={useConfirmPaused(workspaceId, item)}
    />
  );
}
