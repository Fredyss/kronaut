import { Label, Select } from '@kronaut/ui';
import { useId } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import type { Channel } from '../../../records/channels/queries.ts';

interface ChannelFieldProps {
  readonly channels: readonly Channel[];
  readonly loading: boolean;
  readonly value: string;
  readonly error: string | undefined;
  onValueChange(value: string): void;
}

export function ChannelField({
  channels,
  loading,
  value,
  error,
  onValueChange,
}: ChannelFieldProps) {
  const id = useId();
  const errorId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{integrationsText.integrations_standing_channel()}</Label>
      <Select
        id={id}
        value={value}
        disabled={loading}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : errorId}
        onChange={(event) => onValueChange(event.currentTarget.value)}
      >
        <option value="">
          {loading ? m.loading() : integrationsText.integrations_standing_choose()}
        </option>
        {channels.map((channel) => (
          <option key={channel.id} value={channel.id}>
            {channel.displayName}
          </option>
        ))}
      </Select>
      {error === undefined ? null : (
        <p id={errorId} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
