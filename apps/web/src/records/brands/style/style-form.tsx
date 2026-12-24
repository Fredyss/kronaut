import { Button } from '@kronaut/ui';
import { type FormEvent, useState } from 'react';
import { resetUnconfirmed, Unconfirmed } from '../../../base/ui/unconfirmed.tsx';
import { m as settingsText } from '../../../i18n/settings.ts';
import {
  bodyOf,
  draftFrom,
  type LogoPlace,
  type StyleBody,
  type StyleDraft,
  sameContent,
  sameStyle,
} from './draft.ts';
import { LeavePrompt } from './leave-prompt.tsx';
import { LogoFields, useLogoUpload } from './logo-fields.tsx';
import { ColourFields, FontFields, LayoutFields } from './look-fields.tsx';
import { colourName } from './names.ts';
import { isSavable, problemsOf } from './problems.ts';
import { StylePreview } from './style-preview.tsx';
import { BACKGROUNDS, type BrandStyle, type Catalogue, type Logo } from './styles.ts';
import { ToneFields } from './tone-fields.tsx';
import { type BrandRef, useSaveStyle } from './writes.ts';

function unreadableOf(
  style: BrandStyle | undefined,
  { colours }: StyleDraft,
  locale: string,
): string | null {
  if (style === undefined) return null;
  const changed = BACKGROUNDS.some(
    (name) => style.colours[name].toUpperCase() !== colours[name].toUpperCase(),
  );
  if (changed) return null;
  const names = BACKGROUNDS.filter((name) => !style.backgrounds.includes(name)).map(colourName);
  return names.length === 0 ? null : new Intl.ListFormat(locale).format(names);
}

interface SaveFailureProps {
  readonly save: ReturnType<typeof useSaveStyle>;
  readonly version: number;
  readonly uploading: boolean;
  onReload(): void;
}

function SaveFailure({ save, version, uploading, onReload }: SaveFailureProps) {
  const { failure } = save;
  if (failure === null || failure.class === 'reauth') return null;
  if (failure.class === 'ambiguous') return <Unconfirmed write={save} blocked={uploading} />;
  const conflict = failure.class === 'changed' && failure.code === 'version_conflict';
  // The refused save met this form's own earlier one, and the draft has moved on to its version.
  if (conflict && save.variables?.expectedVersion !== version) return null;
  return (
    <div role="alert" className="flex flex-col items-start gap-2 text-destructive text-sm">
      <p>{failure.text}</p>
      {conflict ? (
        <Button type="button" size="sm" variant="outline" onClick={onReload}>
          {settingsText.settings_style_reload()}
        </Button>
      ) : null}
    </div>
  );
}

interface StyleFormProps {
  readonly brand: BrandRef;
  readonly style: BrandStyle | undefined;
  readonly latest: BrandStyle | undefined;
  readonly catalogue: Catalogue;
  readonly locale: string;
  onReload(): void;
}

function useStyleForm({ brand, style, latest, catalogue }: StyleFormProps) {
  const [saved, setSaved] = useState(style);
  const [start, setStart] = useState(() => draftFrom(style, catalogue));
  const [draft, setDraft] = useState(start);
  const [unsure, setUnsure] = useState<StyleBody | null>(null);
  const save = useSaveStyle(brand, (next) => {
    const fresh = draftFrom(next, catalogue);
    setSaved(next);
    setStart(fresh);
    setDraft(fresh);
    setUnsure(null);
  });
  // A save whose answer was lost may have gone through; then the next one starts from its version.
  if (unsure !== null && latest !== undefined && latest.version > start.version) {
    const stored = draftFrom(latest, catalogue);
    setUnsure(null);
    if (sameContent(bodyOf(stored), unsure)) {
      setSaved(latest);
      setStart(stored);
      setDraft((current) => ({ ...current, version: latest.version }));
    }
  }
  const change = (edit: Partial<StyleDraft> | ((current: StyleDraft) => Partial<StyleDraft>)) => {
    if (save.failure?.class === 'ambiguous') setUnsure(save.variables ?? null);
    resetUnconfirmed(save);
    setDraft((current) => ({
      ...current,
      ...(typeof edit === 'function' ? edit(current) : edit),
    }));
  };
  const place = (at: LogoPlace, logo: Logo | null) =>
    change((current) => ({ logos: { ...current.logos, [at]: logo } }));
  const upload = useLogoUpload(brand, place);
  const dirty = !sameStyle(draft, start) || upload.uploading !== null;
  return { saved, draft, dirty, save, change, upload, place };
}

export function StyleForm(props: StyleFormProps) {
  const { brand, catalogue, locale, onReload } = props;
  const { saved, draft, dirty, save, change, upload, place } = useStyleForm(props);
  const problems = problemsOf(draft);
  const savable = isSavable(problems) && dirty && !save.isPending && upload.uploading === null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (savable) save.mutate(bodyOf(draft));
  };
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <form onSubmit={submit} noValidate>
        <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-6">
          <LogoFields upload={upload} logos={draft.logos} onChange={place} />
          <ColourFields
            colours={draft.colours}
            invalid={problems.colours}
            unreadable={unreadableOf(saved, draft, locale)}
            onChange={(name, value) => change({ colours: { ...draft.colours, [name]: value } })}
          />
          <FontFields
            catalogue={catalogue}
            headingFont={draft.headingFont}
            textFont={draft.textFont}
            onChange={change}
          />
          <LayoutFields
            catalogue={catalogue}
            chosen={draft.layouts}
            missing={problems.layouts}
            onChange={(layouts) => change({ layouts })}
          />
          <ToneFields tone={draft} problems={problems} onChange={change} />
          <div className="flex flex-col items-start gap-3">
            <SaveFailure
              save={save}
              version={draft.version}
              uploading={upload.uploading !== null}
              onReload={onReload}
            />
            {problems.logo && dirty ? (
              <p className="text-muted-foreground text-sm">
                {settingsText.settings_style_logo_missing()}
              </p>
            ) : null}
            <Button type="submit" disabled={!savable}>
              {settingsText.settings_style_save()}
            </Button>
          </div>
        </fieldset>
      </form>
      <StylePreview
        brand={brand}
        draft={draft}
        problems={problems}
        layouts={catalogue.layouts.filter(({ id }) => draft.layouts.has(id))}
      />
      <LeavePrompt dirty={dirty} saving={save.isPending} />
    </div>
  );
}
