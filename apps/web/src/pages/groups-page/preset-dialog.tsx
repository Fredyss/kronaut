import { Button, Label, Modal, Select } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { savedTextsKey, savedTextsQuery } from '../../content/saved-texts/saved-texts.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { channelsQuery } from '../../records/channels/queries.ts';
import { useGroupSavedText } from '../../records/groups/presets.ts';
import type { Group } from '../../records/groups/queries.ts';
import { ChannelPreset, hasPresetSettings } from './preset-settings.tsx';
import { SaveNote } from './save-note.tsx';

interface PresetProps {
  readonly workspaceId: string;
  readonly group: Group;
}

function StarterText({ workspaceId, group }: PresetProps) {
  const id = useId();
  const texts = useQuery(savedTextsQuery(useApiClient(), workspaceId));
  const save = useGroupSavedText(workspaceId, group.id, [savedTextsKey(workspaceId)]);
  if (texts.data === undefined) return <LoadState failed={texts.isError} />;
  const value = (save.isPending ? save.variables : group.savedTextId) ?? '';
  const listed = value === '' || texts.data.some((text) => text.id === value);
  return (
    <div className="flex flex-col gap-2">
      {texts.data.length === 0 && value === '' ? (
        <p className="text-muted-foreground text-sm">
          {settingsText.settings_group_preset_text_empty()}
        </p>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor={id}>{settingsText.settings_group_preset_text()}</Label>
          <Select
            id={id}
            value={value}
            disabled={save.isPending}
            className="min-w-0 max-w-56"
            onChange={(event) => save.mutate(event.currentTarget.value || null)}
          >
            <option value="">{settingsText.settings_group_preset_text_none()}</option>
            {listed ? null : (
              <option value={value}>{settingsText.settings_group_preset_text_unavailable()}</option>
            )}
            {texts.data.map((text) => (
              <option key={text.id} value={text.id}>
                {text.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <SaveNote write={save} />
    </div>
  );
}

function ChannelPresets({ workspaceId, group }: PresetProps) {
  // A channel that leaves the group while the dialog is open stays, so its failed save can say so.
  const [shownIds] = useState(group.channelIds);
  const channels = useQuery(channelsQuery(useApiClient(), workspaceId));
  if (channels.data === undefined) return <LoadState failed={channels.isError} />;
  const members = channels.data.filter(
    (channel) => shownIds.includes(channel.id) && hasPresetSettings(channel),
  );
  if (members.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {settingsText.settings_group_preset_no_settings()}
      </p>
    );
  }
  return members.map((channel) => (
    <ChannelPreset key={channel.id} workspaceId={workspaceId} group={group} channel={channel} />
  ));
}

export function PresetDialog({
  workspaceId,
  group,
  onClose,
}: PresetProps & { readonly onClose: () => void }) {
  const titleId = useId();
  const introId = useId();
  return (
    <Modal labelledBy={titleId} describedBy={introId} onCancel={onClose}>
      <div className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {settingsText.settings_group_preset_of({ name: group.name })}
        </h2>
        <p id={introId} className="text-muted-foreground text-sm">
          {settingsText.settings_group_preset_intro()}
        </p>
        <StarterText workspaceId={workspaceId} group={group} />
        <ChannelPresets workspaceId={workspaceId} group={group} />
        <div className="flex justify-end">
          <Button type="button" onClick={onClose}>
            {settingsText.settings_group_done()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
