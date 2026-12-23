import { Button, cn, SettingsCard } from '@kronaut/ui';
import { type ChangeEvent, useId, useRef, useState } from 'react';
import { toBase64 } from '../../../base/api/file-bytes.ts';
import { refusedText } from '../../../base/api/write-failure.ts';
import { Unconfirmed } from '../../../base/ui/unconfirmed.tsx';
import { m as settingsText } from '../../../i18n/settings.ts';
import type { LogoPlace, StyleDraft } from './draft.ts';
import type { Logo } from './styles.ts';
import { type BrandRef, useAddLogo } from './writes.ts';

const LOGO_TYPES: readonly string[] = ['image/png', 'image/webp'];
const LOGO_MAX_BYTES = 2 * 1024 * 1024;

const PLACES: readonly { place: LogoPlace; label: () => string; background: string }[] = [
  {
    place: 'onLight',
    label: () => settingsText.settings_style_logo_on_light(),
    background: 'bg-white text-neutral-600',
  },
  {
    place: 'onDark',
    label: () => settingsText.settings_style_logo_on_dark(),
    background: 'bg-neutral-950 text-neutral-400',
  },
];

function fileProblem(file: File): string | null {
  if (!LOGO_TYPES.includes(file.type)) return settingsText.settings_style_logo_type();
  return file.size > LOGO_MAX_BYTES ? settingsText.settings_style_logo_size() : null;
}

interface LogoFieldProps {
  readonly label: string;
  readonly background: string;
  readonly logo: Logo | null;
  readonly busy: boolean;
  readonly uploading: boolean;
  readonly error: string | null;
  onPick(file: File): void;
  onRemove(): void;
}

function LogoField(props: LogoFieldProps) {
  const { label, background, logo, busy, uploading, error, onPick, onRemove } = props;
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const picked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file !== undefined) onPick(file);
  };
  const action =
    logo === null
      ? settingsText.settings_style_logo_upload()
      : settingsText.settings_style_logo_replace();
  return (
    <fieldset
      aria-describedby={error === null ? undefined : errorId}
      className="flex min-w-0 flex-col gap-2"
    >
      <legend className="mb-2 font-medium text-sm">{label}</legend>
      <div
        className={cn(
          'flex h-28 items-center justify-center rounded-md border p-5 text-sm',
          background,
        )}
      >
        {logo === null ? (
          settingsText.settings_style_logo_none()
        ) : (
          <img src={logo.url} alt={label} className="max-h-full max-w-full object-contain" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={LOGO_TYPES.join(',')}
          aria-label={label}
          hidden
          onChange={picked}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          {uploading ? settingsText.settings_style_logo_uploading() : action}
        </Button>
        {logo === null ? null : (
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onRemove}>
            {settingsText.settings_style_logo_remove()}
          </Button>
        )}
      </div>
      {error === null ? null : (
        <p id={errorId} role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </fieldset>
  );
}

type PlaceLogo = (place: LogoPlace, logo: Logo | null) => void;

export function useLogoUpload(brand: BrandRef, onAdded: PlaceLogo) {
  const add = useAddLogo(brand, (logo, place) => onAdded(place, logo));
  const [reading, setReading] = useState<LogoPlace | null>(null);
  const [refused, setRefused] = useState<{ place: LogoPlace; text: string } | null>(null);
  const pick = async (place: LogoPlace, file: File) => {
    add.reset();
    const text = fileProblem(file);
    setRefused(text === null ? null : { place, text });
    if (text !== null) return;
    setReading(place);
    try {
      add.mutate({ place, dataBase64: await toBase64(file) });
    } finally {
      setReading(null);
    }
  };
  const errorAt = (place: LogoPlace) => {
    if (refused?.place === place) return refused.text;
    return add.variables?.place === place ? refusedText(add.failure) : null;
  };
  const uploading = add.isPending ? add.variables.place : reading;
  return { add, pick, errorAt, uploading };
}

interface LogoFieldsProps {
  readonly upload: ReturnType<typeof useLogoUpload>;
  readonly logos: StyleDraft['logos'];
  readonly onChange: PlaceLogo;
}

export function LogoFields({ upload, logos, onChange }: LogoFieldsProps) {
  const { add, pick, errorAt, uploading } = upload;
  return (
    <SettingsCard title={settingsText.settings_style_logo()}>
      <div className="flex flex-col gap-4 px-6 py-4">
        <p className="text-muted-foreground text-sm">{settingsText.settings_style_logo_hint()}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {PLACES.map(({ place, label, background }) => (
            <LogoField
              key={place}
              label={label()}
              background={background}
              logo={logos[place]}
              busy={uploading !== null}
              uploading={uploading === place}
              error={errorAt(place)}
              onPick={(file) => void pick(place, file)}
              onRemove={() => onChange(place, null)}
            />
          ))}
        </div>
        <Unconfirmed write={add} />
      </div>
    </SettingsCard>
  );
}
