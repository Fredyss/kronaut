import { Button } from '@kronaut/ui';
import { useId } from 'react';
import { m } from '../../locale/i18n.ts';
import { networkBeside } from '../ui.ts';
import {
  brandedContent,
  type ConsentChoices,
  INTERACTIONS,
  type Interaction,
  isTurnedOff,
  type LiveOptions,
  ONLY_ME,
  privacyOptions,
} from './consent.ts';
import { DisclosureField } from './disclosure-field.tsx';
import type { ConsentEntry } from './use-consents.ts';

const PRIVACY_LABELS: Readonly<Record<string, () => string>> = {
  PUBLIC_TO_EVERYONE: () => m.tiktok_privacy_public(),
  MUTUAL_FOLLOW_FRIENDS: () => m.tiktok_privacy_friends(),
  FOLLOWER_OF_CREATOR: () => m.tiktok_privacy_followers(),
  SELF_ONLY: () => m.tiktok_privacy_only_me(),
};

const INTERACTION_LABELS: Readonly<Record<Interaction, () => string>> = {
  allowComment: () => m.tiktok_comment(),
  allowDuet: () => m.tiktok_duet(),
  allowStitch: () => m.tiktok_stitch(),
};

export interface FieldProps {
  readonly live: LiveOptions;
  readonly choices: ConsentChoices;
  readonly disabled: boolean;
  onChange(choices: ConsentChoices): void;
}

function privacyLabel(value: string, label: string): string {
  return Object.hasOwn(PRIVACY_LABELS, value) ? (PRIVACY_LABELS[value]?.() ?? label) : label;
}

function PrivacyField({ live, choices, disabled, onChange }: FieldProps) {
  const name = useId();
  const reasonId = useId();
  const branded = brandedContent(choices);
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-sm">{m.tiktok_privacy()}</legend>
      {live.appReviewed ? null : (
        <p className="text-muted-foreground text-xs">{m.tiktok_private_until_audit()}</p>
      )}
      <div className="flex flex-wrap gap-4 text-sm">
        {privacyOptions(live).map(({ value, label }) => {
          const blocked = branded && value === ONLY_ME;
          return (
            <label key={value} className="flex items-center gap-2 has-disabled:opacity-50">
              <input
                type="radio"
                name={name}
                value={value}
                checked={choices.privacyLevel === value}
                disabled={disabled || blocked}
                aria-describedby={blocked ? reasonId : undefined}
                onChange={() => onChange({ ...choices, privacyLevel: value })}
              />
              {privacyLabel(value, label)}
            </label>
          );
        })}
      </div>
      {branded ? (
        <p id={reasonId} className="text-muted-foreground text-xs">
          {m.tiktok_branded_private()}
        </p>
      ) : null}
    </fieldset>
  );
}

function InteractionsField({ live, choices, disabled, onChange }: FieldProps) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium text-sm">{m.tiktok_interactions()}</legend>
      <div className="flex flex-col gap-1 text-sm">
        {INTERACTIONS.map((interaction) => {
          const off = isTurnedOff(live, interaction);
          return (
            <label key={interaction} className="flex items-center gap-2 has-disabled:opacity-50">
              <input
                type="checkbox"
                checked={choices[interaction] && !off}
                disabled={disabled || off}
                onChange={(event) =>
                  onChange({ ...choices, [interaction]: event.currentTarget.checked })
                }
              />
              {INTERACTION_LABELS[interaction]()}
              {off ? (
                <span className="text-muted-foreground text-xs">{m.tiktok_turned_off()}</span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Unreachable({ entry }: { readonly entry: ConsentEntry }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert" className="text-destructive text-sm">
        {m.tiktok_unreachable()}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={entry.live.isFetching}
        onClick={() => void entry.live.refetch()}
      >
        {m.tiktok_retry()}
      </Button>
    </div>
  );
}

function Choices({
  entry,
  disabled,
}: {
  readonly entry: ConsentEntry;
  readonly disabled: boolean;
}) {
  const live = entry.live.data;
  if (live === undefined) {
    if (entry.live.isError) return <Unreachable entry={entry} />;
    return <p className="text-muted-foreground text-sm">{m.loading()}</p>;
  }
  const field = { live, choices: entry.choices, disabled, onChange: entry.set };
  return (
    <>
      {live.nickname === null ? null : (
        <p className="text-sm">{m.tiktok_posting_as({ nickname: live.nickname })}</p>
      )}
      <PrivacyField {...field} />
      <InteractionsField {...field} />
      <DisclosureField {...field} />
    </>
  );
}

export function ConsentPanel({
  entry,
  disabled,
}: {
  readonly entry: ConsentEntry;
  readonly disabled: boolean;
}) {
  const { label } = entry.channel;
  return (
    <fieldset className="flex flex-col gap-4 rounded-md border bg-card p-4">
      <legend className="wrap-anywhere px-1 font-medium text-sm">
        {networkBeside(label, 'tiktok') === null ? label : m.tiktok_panel_title({ channel: label })}
      </legend>
      <Choices entry={entry} disabled={disabled} />
    </fieldset>
  );
}
