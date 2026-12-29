import { Button, Label, SettingsCard, Textarea } from '@kronaut/ui';
import { useId } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';
import { type Sample, type StyleDraft, sampleOf } from './draft.ts';
import {
  DESCRIPTION_MAX,
  SAMPLE_MAX,
  SAMPLES_MAX,
  type StyleProblems,
  WORD_MAX,
  WORDS_MAX,
} from './problems.ts';

type Tone = Pick<StyleDraft, 'description' | 'use' | 'avoid' | 'samples'>;

interface WordsFieldProps {
  readonly label: string;
  readonly value: string;
  readonly invalid: boolean;
  onChange(value: string): void;
}

function WordsField({ label, value, invalid, onChange }: WordsFieldProps) {
  const id = useId();
  const hintId = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        rows={2}
        value={value}
        aria-invalid={invalid}
        aria-describedby={hintId}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p
        id={hintId}
        className={invalid ? 'text-destructive text-sm' : 'text-muted-foreground text-sm'}
      >
        {invalid
          ? settingsText.settings_style_words_limit({ words: WORDS_MAX, characters: WORD_MAX })
          : settingsText.settings_style_words_hint()}
      </p>
    </div>
  );
}

function Samples({
  samples,
  onChange,
}: {
  readonly samples: readonly Sample[];
  onChange(samples: readonly Sample[]): void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1.5 font-medium text-sm">
        {settingsText.settings_style_samples()}
      </legend>
      {samples.map(({ id, text }, index) => (
        <div key={id} className="flex flex-col items-end gap-1.5">
          <Textarea
            rows={3}
            aria-label={settingsText.settings_style_sample({ number: index + 1 })}
            value={text}
            maxLength={SAMPLE_MAX}
            onChange={(event) => {
              const next = { id, text: event.currentTarget.value };
              onChange(samples.map((sample) => (sample.id === id ? next : sample)));
            }}
          />
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={settingsText.settings_style_sample_remove({ number: index + 1 })}
            onClick={() => onChange(samples.filter((sample) => sample.id !== id))}
          >
            {settingsText.settings_style_logo_remove()}
          </Button>
        </div>
      ))}
      {samples.length >= SAMPLES_MAX ? null : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => onChange([...samples, sampleOf('')])}
        >
          {settingsText.settings_style_sample_add()}
        </Button>
      )}
    </fieldset>
  );
}

interface ToneFieldsProps {
  readonly tone: Tone;
  readonly problems: StyleProblems;
  onChange(tone: Partial<Tone>): void;
}

export function ToneFields({ tone, problems, onChange }: ToneFieldsProps) {
  const descriptionId = useId();
  return (
    <SettingsCard title={settingsText.settings_style_tone()}>
      <div className="flex flex-col gap-4 px-6 py-4">
        <p className="text-muted-foreground text-sm">{settingsText.settings_style_tone_hint()}</p>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={descriptionId}>{settingsText.settings_style_tone_description()}</Label>
          <Textarea
            id={descriptionId}
            rows={4}
            value={tone.description}
            maxLength={DESCRIPTION_MAX}
            onChange={(event) => onChange({ description: event.currentTarget.value })}
          />
        </div>
        <WordsField
          label={settingsText.settings_style_tone_use()}
          value={tone.use}
          invalid={problems.use}
          onChange={(use) => onChange({ use })}
        />
        <WordsField
          label={settingsText.settings_style_tone_avoid()}
          value={tone.avoid}
          invalid={problems.avoid}
          onChange={(avoid) => onChange({ avoid })}
        />
        <Samples samples={tone.samples} onChange={(samples) => onChange({ samples })} />
      </div>
    </SettingsCard>
  );
}
