import { Switch } from '@kronaut/ui';
import { useId } from 'react';
import { m } from '../../locale/i18n.ts';
import { brandedBlocked, brandedContent, disclosureMissing } from './consent.ts';
import type { FieldProps } from './consent-panel.tsx';

function labelHint(yourBrand: boolean, branded: boolean): string | null {
  if (branded) return m.tiktok_label_paid();
  return yourBrand ? m.tiktok_label_promotional() : null;
}

function Option({
  label,
  hint,
  checked,
  disabled,
  reason,
  onChange,
}: {
  readonly label: string;
  readonly hint: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  readonly reason: string | null;
  onChange(checked: boolean): void;
}) {
  return (
    <label className="flex items-start gap-2 text-sm has-disabled:opacity-50">
      <input
        type="checkbox"
        className="mt-1"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="text-muted-foreground text-xs">{reason ?? hint}</span>
      </span>
    </label>
  );
}

function Kinds({ live, choices, disabled, onChange }: FieldProps) {
  const blocked = brandedBlocked(choices, live);
  const hint = labelHint(choices.yourBrand, brandedContent(choices));
  return (
    <div className="flex flex-col gap-2 pl-1">
      <Option
        label={m.tiktok_your_brand()}
        hint={m.tiktok_your_brand_hint()}
        checked={choices.yourBrand}
        disabled={disabled}
        reason={null}
        onChange={(yourBrand) => onChange({ ...choices, yourBrand })}
      />
      <Option
        label={m.tiktok_branded()}
        hint={m.tiktok_branded_hint()}
        checked={choices.brandedContent}
        disabled={disabled || blocked}
        reason={blocked ? m.tiktok_branded_private() : null}
        onChange={(branded) => onChange({ ...choices, brandedContent: branded })}
      />
      {disclosureMissing(choices) ? (
        <p className="text-destructive text-xs">{m.tiktok_disclose_missing()}</p>
      ) : null}
      {hint === null ? null : <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

export function DisclosureField(props: FieldProps) {
  const { choices, disabled, onChange } = props;
  const id = useId();
  const hintId = useId();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <Switch
          id={id}
          checked={choices.disclose}
          disabled={disabled}
          aria-describedby={hintId}
          onCheckedChange={(disclose) =>
            onChange({ ...choices, disclose, yourBrand: false, brandedContent: false })
          }
        />
        <label htmlFor={id} className="font-medium text-sm">
          {m.tiktok_disclose()}
        </label>
      </div>
      <p id={hintId} className="text-muted-foreground text-xs">
        {m.tiktok_disclose_hint()}
      </p>
      {choices.disclose ? <Kinds {...props} /> : null}
    </div>
  );
}
