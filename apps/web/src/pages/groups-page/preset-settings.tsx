import { Label, Select, Switch } from '@kronaut/ui';
import { type ComponentType, useId } from 'react';
import { networkBeside } from '../../base/providers/ui.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import type { Channel } from '../../records/channels/queries.ts';
import { type PresetSettings, presetSettings } from '../../records/groups/preset-settings.ts';
import { useGroupChannelSettings } from '../../records/groups/presets.ts';
import type { Group } from '../../records/groups/queries.ts';
import { SaveNote } from './save-note.tsx';

interface FieldsProps {
  readonly channel: Channel;
  readonly settings: PresetSettings;
  readonly pending: boolean;
  onSet(field: string, value: string | boolean | null): void;
}

interface ChoiceProps {
  readonly label: string;
  readonly value: string;
  readonly options: readonly { readonly value: string; readonly label: string }[];
  readonly pending: boolean;
  onPick(value: string): void;
}

function Choice({ label, value, options, pending, onPick }: ChoiceProps) {
  const id = useId();
  const known = value === '' || options.some((option) => option.value === value);
  const shown = known ? options : [...options, { value, label: value }];
  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        value={value}
        disabled={pending}
        className="min-w-0 max-w-56"
        onChange={(event) => onPick(event.currentTarget.value)}
      >
        <option value="">{settingsText.settings_group_preset_unset()}</option>
        {shown.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function PinterestFields({ channel, settings, pending, onSet }: FieldsProps) {
  const value = typeof settings.boardId === 'string' ? settings.boardId : '';
  const options = channel.settingOptions.boardId ?? [];
  if (options.length === 0 && value === '') {
    return (
      <p className="text-muted-foreground text-sm">
        {settingsText.settings_group_preset_no_boards()}
      </p>
    );
  }
  return (
    <Choice
      label={settingsText.settings_group_preset_board()}
      value={value}
      options={options}
      pending={pending}
      onPick={(boardId) => onSet('boardId', boardId || null)}
    />
  );
}

const AUDIENCE_VALUES: Readonly<Record<string, boolean>> = { kids: true, not_kids: false };

function audienceOf(madeForKids: unknown): string {
  if (typeof madeForKids !== 'boolean') return '';
  return madeForKids ? 'kids' : 'not_kids';
}

function YoutubeFields({ settings, pending, onSet }: FieldsProps) {
  return (
    <>
      <Choice
        label={settingsText.settings_group_preset_visibility()}
        value={typeof settings.privacy === 'string' ? settings.privacy : ''}
        options={[
          { value: 'public', label: settingsText.settings_group_preset_public() },
          { value: 'unlisted', label: settingsText.settings_group_preset_unlisted() },
          { value: 'private', label: settingsText.settings_group_preset_private() },
        ]}
        pending={pending}
        onPick={(privacy) => onSet('privacy', privacy || null)}
      />
      <Choice
        label={settingsText.settings_group_preset_audience()}
        value={audienceOf(settings.madeForKids)}
        options={[
          { value: 'kids', label: settingsText.settings_group_preset_kids() },
          { value: 'not_kids', label: settingsText.settings_group_preset_not_kids() },
        ]}
        pending={pending}
        onPick={(audience) => onSet('madeForKids', AUDIENCE_VALUES[audience] ?? null)}
      />
    </>
  );
}

function Toggle({
  label,
  checked,
  pending,
  onToggle,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly pending: boolean;
  onToggle(on: boolean): void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <span id={id} className="font-medium text-sm">
        {label}
      </span>
      <Switch
        aria-labelledby={id}
        checked={checked}
        disabled={pending}
        onCheckedChange={onToggle}
      />
    </div>
  );
}

function DiscordFields({ settings, pending, onSet }: FieldsProps) {
  return (
    <>
      <Toggle
        label={settingsText.settings_group_preset_silent()}
        checked={settings.silent === true}
        pending={pending}
        onToggle={(on) => onSet('silent', on || null)}
      />
      <Toggle
        label={settingsText.settings_group_preset_ping_everyone()}
        checked={settings.pingEveryone === true}
        pending={pending}
        onToggle={(on) => onSet('pingEveryone', on || null)}
      />
    </>
  );
}

const FIELDS: ReadonlyMap<string, ComponentType<FieldsProps>> = new Map([
  ['discord', DiscordFields],
  ['discord_bot', DiscordFields],
  ['pinterest', PinterestFields],
  ['youtube', YoutubeFields],
]);

export function hasPresetSettings(channel: Channel): boolean {
  return FIELDS.has(channel.provider);
}

interface ChannelPresetProps {
  readonly workspaceId: string;
  readonly group: Group;
  readonly channel: Channel;
}

export function ChannelPreset({ workspaceId, group, channel }: ChannelPresetProps) {
  const save = useGroupChannelSettings(workspaceId, group.id, channel.id);
  const Fields = FIELDS.get(channel.provider);
  if (Fields === undefined) return null;
  const stored = presetSettings(group, channel.id);
  const settings = save.isPending ? { ...stored, ...save.variables } : stored;
  const network = networkBeside(channel.displayName, channel.provider);
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-xl bg-secondary p-4">
      <legend className="sr-only">
        {[channel.displayName, network].filter((part) => part !== null).join(' ')}
      </legend>
      <p aria-hidden="true" className="text-sm">
        {channel.displayName} <span className="text-muted-foreground">{network}</span>
      </p>
      <Fields
        channel={channel}
        settings={settings}
        pending={save.isPending}
        onSet={(field, value) => save.mutate({ [field]: value })}
      />
      <SaveNote write={save} />
    </fieldset>
  );
}
