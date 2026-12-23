import { Label, Segmented, Select } from '@kronaut/ui';
import { useEffect, useId, useRef } from 'react';
import { m as mediaText } from '../../../i18n/media.ts';
import type { Catalogue } from '../../../records/brands/style/styles.ts';
import type { ImageDraft, Setup } from './draft.ts';
import { colourName, formatName, layoutName } from './names.ts';

interface Option {
  readonly id: string;
  readonly name: string;
}

interface ChoiceProps {
  readonly label: string;
  readonly options: readonly Option[];
  readonly value: string;
  readonly focused?: boolean;
  onChange(id: string): void;
}

function Choice({ label, options, value, focused = false, onChange }: ChoiceProps) {
  const id = useId();
  const select = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (focused) select.current?.focus();
  }, [focused]);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        ref={select}
        id={id}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </Select>
    </div>
  );
}

interface BrandChoiceProps {
  readonly brands: readonly Option[];
  readonly value: string | null;
  readonly focused?: boolean;
  onPick(brandId: string): void;
}

export function BrandChoice({ brands, value, focused = false, onPick }: BrandChoiceProps) {
  const none = { id: '', name: mediaText.media_brand_pick() };
  return (
    <Choice
      label={mediaText.media_brand_brand()}
      options={value === null ? [none, ...brands] : brands}
      value={value ?? ''}
      focused={focused}
      onChange={(id) => id !== '' && onPick(id)}
    />
  );
}

interface LookChoicesProps {
  readonly draft: ImageDraft;
  readonly setup: Setup;
  readonly brands: readonly Option[];
  readonly formats: Catalogue['formats'];
  readonly brandAsked: boolean;
  onChange(part: Partial<ImageDraft>): void;
}

export function LookChoices(props: LookChoicesProps) {
  const { draft, setup, brands, formats, brandAsked, onChange } = props;
  const { style, layouts, layout, background } = setup;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <BrandChoice
          brands={brands}
          value={style.brandId}
          focused={brandAsked}
          onPick={(brandId) => onChange({ brandId, background: null })}
        />
        <Choice
          label={mediaText.media_brand_layout()}
          options={layouts.map(({ id }) => ({ id, name: layoutName(id) }))}
          value={layout.id}
          onChange={(id) => onChange({ layout: id })}
        />
      </div>
      <div className="flex flex-col items-start gap-1.5">
        <span aria-hidden="true" className="font-medium text-sm">
          {mediaText.media_brand_format()}
        </span>
        <Segmented
          label={mediaText.media_brand_format()}
          segments={formats.map(({ id }) => ({
            value: id,
            label: formatName(id),
            pressed: id === draft.format,
          }))}
          onPick={(format) => onChange({ format })}
        />
      </div>
      {style.backgrounds.length < 2 ? null : (
        <div className="flex flex-col items-start gap-1.5">
          <span aria-hidden="true" className="font-medium text-sm">
            {mediaText.media_brand_background()}
          </span>
          <Segmented
            label={mediaText.media_brand_background()}
            segments={style.backgrounds.map((name) => ({
              value: name,
              label: colourName(name),
              pressed: name === background,
              icon: (
                <span
                  className="size-4 rounded-full border border-neutral-400"
                  style={{ backgroundColor: style.colours[name] }}
                />
              ),
            }))}
            onPick={(name) => onChange({ background: name })}
          />
        </div>
      )}
    </>
  );
}
