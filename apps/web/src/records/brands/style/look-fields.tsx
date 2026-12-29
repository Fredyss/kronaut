import { CheckField, Input, Label, Select, SettingsCard, SettingsRow } from '@kronaut/ui';
import { useId } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';
import type { StyleDraft } from './draft.ts';
import { colourName, layoutName } from './names.ts';
import type { StyleProblems } from './problems.ts';
import { BACKGROUNDS, type Background, type Catalogue } from './styles.ts';

interface ColourFieldProps {
  readonly name: string;
  readonly value: string;
  readonly invalid: boolean;
  onChange(value: string): void;
}

function ColourField({ name, value, invalid, onChange }: ColourFieldProps) {
  const id = useId();
  const errorId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{name}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={settingsText.settings_style_color_pick({ name })}
          value={invalid ? '#000000' : value.toLowerCase()}
          onChange={(event) => onChange(event.currentTarget.value.toUpperCase())}
          className="size-10 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1 focus-visible:outline-2 focus-visible:outline-ring"
        />
        <Input
          id={id}
          value={value}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={invalid ? errorId : undefined}
          onChange={(event) => onChange(event.currentTarget.value.trim())}
          className="font-mono"
        />
      </div>
      {invalid ? (
        <p id={errorId} className="text-destructive text-sm">
          {settingsText.settings_style_color_invalid()}
        </p>
      ) : null}
    </div>
  );
}

interface ColourFieldsProps {
  readonly colours: StyleDraft['colours'];
  readonly invalid: StyleProblems['colours'];
  readonly unreadable: string | null;
  onChange(name: Background, value: string): void;
}

export function ColourFields({ colours, invalid, unreadable, onChange }: ColourFieldsProps) {
  return (
    <SettingsCard title={settingsText.settings_style_colors()}>
      <div className="flex flex-col gap-4 px-6 py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {BACKGROUNDS.map((name) => (
            <ColourField
              key={name}
              name={colourName(name)}
              value={colours[name]}
              invalid={invalid.has(name)}
              onChange={(value) => onChange(name, value)}
            />
          ))}
        </div>
        {unreadable === null ? null : (
          <p className="text-muted-foreground text-sm">
            {settingsText.settings_style_unreadable({ colors: unreadable })}
          </p>
        )}
      </div>
    </SettingsCard>
  );
}

interface FontRowProps {
  readonly label: string;
  readonly fonts: Catalogue['textFonts'];
  readonly value: string;
  onChange(id: string): void;
}

function FontRow({ label, fonts, value, onChange }: FontRowProps) {
  return (
    <SettingsRow label={label}>
      {(ids) => (
        <Select {...ids} value={value} onChange={(event) => onChange(event.currentTarget.value)}>
          {fonts.map((font) => (
            <option key={font.id} value={font.id}>
              {font.name}
            </option>
          ))}
        </Select>
      )}
    </SettingsRow>
  );
}

interface FontFieldsProps {
  readonly catalogue: Catalogue;
  readonly headingFont: string;
  readonly textFont: string;
  onChange(fonts: { readonly headingFont?: string; readonly textFont?: string }): void;
}

export function FontFields({ catalogue, headingFont, textFont, onChange }: FontFieldsProps) {
  return (
    <SettingsCard title={settingsText.settings_style_fonts()}>
      <FontRow
        label={settingsText.settings_style_font_heading()}
        fonts={catalogue.headingFonts}
        value={headingFont}
        onChange={(id) => onChange({ headingFont: id })}
      />
      <FontRow
        label={settingsText.settings_style_font_text()}
        fonts={catalogue.textFonts}
        value={textFont}
        onChange={(id) => onChange({ textFont: id })}
      />
    </SettingsCard>
  );
}

interface LayoutFieldsProps {
  readonly catalogue: Catalogue;
  readonly chosen: ReadonlySet<string>;
  readonly missing: boolean;
  onChange(chosen: ReadonlySet<string>): void;
}

export function LayoutFields({ catalogue, chosen, missing, onChange }: LayoutFieldsProps) {
  return (
    <SettingsCard title={settingsText.settings_style_layouts()}>
      <div className="px-6 py-4">
        <CheckField
          label={settingsText.settings_style_layouts_hint()}
          items={catalogue.layouts.map(({ id }) => ({ id, name: layoutName(id) }))}
          checked={chosen}
          error={missing ? settingsText.settings_style_layouts_missing() : undefined}
          onChange={onChange}
        />
      </div>
    </SettingsCard>
  );
}
