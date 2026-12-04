import { TextField } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../base/api/client.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { channelsQuery } from '../../../records/channels/queries.ts';
import { today } from '../draft.ts';
import type { ApiKey } from '../queries.ts';
import { ChannelField } from './channel-field.tsx';
import { type GrantProblem, keyChannels } from './grant-form.ts';

export interface GrantDraft {
  readonly channelId: string;
  readonly endDate: string;
  readonly dailyCap: string;
}

const PROBLEMS: Readonly<Record<GrantProblem, () => string>> = {
  channel: () => integrationsText.integrations_standing_channel_missing(),
  date_past: () => integrationsText.integrations_standing_date_past(),
  date_far: () => integrationsText.integrations_standing_date_far(),
  cap: () => integrationsText.integrations_standing_cap_invalid(),
};

interface GrantFieldsProps {
  readonly workspaceId: string;
  readonly apiKey: ApiKey;
  readonly draft: GrantDraft;
  readonly problem: GrantProblem | null;
  onChange(change: Partial<GrantDraft>): void;
}

export function GrantFields({ workspaceId, apiKey, draft, problem, onChange }: GrantFieldsProps) {
  const client = useApiClient();
  const channels = useQuery(channelsQuery(client, workspaceId));
  const message = (...own: GrantProblem[]) =>
    problem !== null && own.includes(problem) ? PROBLEMS[problem]() : undefined;
  return (
    <>
      <ChannelField
        channels={keyChannels(apiKey, channels.data ?? [])}
        loading={channels.isPending}
        value={draft.channelId}
        error={message('channel')}
        onValueChange={(channelId) => onChange({ channelId })}
      />
      <TextField
        label={integrationsText.integrations_standing_ends()}
        type="date"
        min={today()}
        value={draft.endDate}
        error={message('date_past', 'date_far')}
        onValueChange={(endDate) => onChange({ endDate })}
      />
      <TextField
        label={integrationsText.integrations_standing_cap()}
        inputMode="numeric"
        autoComplete="off"
        value={draft.dailyCap}
        error={message('cap')}
        onValueChange={(dailyCap) => onChange({ dailyCap })}
      />
    </>
  );
}
