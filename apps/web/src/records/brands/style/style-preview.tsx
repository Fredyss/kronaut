import { Label, Select } from '@kronaut/ui';
import { useId, useState } from 'react';
import { m as settingsText } from '../../../i18n/settings.ts';
import { lookOf, type StyleDraft } from './draft.ts';
import type { ImageProblem } from './image-problem.ts';
import { colourName, layoutName } from './names.ts';
import { PictureFrame } from './picture-frame.tsx';
import { type PreviewBody, usePreview } from './preview.ts';
import type { StyleProblems } from './problems.ts';
import { BACKGROUNDS, type Background, type Layout } from './styles.ts';
import type { BrandRef } from './writes.ts';

const EXAMPLES: Readonly<Record<string, () => string>> = {
  'headline.headline': () => settingsText.settings_style_example_headline(),
  'headline.text': () => settingsText.settings_style_example_text(),
  'photo.headline': () => settingsText.settings_style_example_headline(),
  'photo.label': () => settingsText.settings_style_example_label(),
  'quote.quote': () => settingsText.settings_style_example_quote(),
  'quote.name': () => settingsText.settings_style_example_name(),
  'quote.role': () => settingsText.settings_style_example_role(),
  'event.date': () => settingsText.settings_style_example_date(),
  'event.title': () => settingsText.settings_style_example_title(),
  'event.place': () => settingsText.settings_style_example_place(),
  'number.number': () => settingsText.settings_style_example_number(),
  'number.text': () => settingsText.settings_style_example_fact(),
  'list.title': () => settingsText.settings_style_example_headline(),
  'list.point1': () => settingsText.settings_style_example_point1(),
  'list.point2': () => settingsText.settings_style_example_point2(),
  'list.point3': () => settingsText.settings_style_example_point3(),
  'product.name': () => settingsText.settings_style_example_product(),
  'product.price': () => settingsText.settings_style_example_price(),
  'product.text': () => settingsText.settings_style_example_text(),
};

function exampleTexts({ id: layout, texts }: Layout): Record<string, string> {
  return Object.fromEntries(
    texts.flatMap(({ id }) => {
      const example = EXAMPLES[`${layout}.${id}`];
      return example === undefined ? [] : [[id, example()]];
    }),
  );
}

function problemText({ code }: ImageProblem): string {
  if (code === 'contrast_too_low') return settingsText.settings_style_preview_contrast();
  if (code === 'logo_damaged') return settingsText.settings_style_preview_logo_damaged();
  return settingsText.settings_style_preview_failed();
}

interface StylePreviewProps {
  readonly brand: BrandRef;
  readonly draft: StyleDraft;
  readonly problems: StyleProblems;
  readonly layouts: readonly Layout[];
}

export function StylePreview({ brand, draft, problems, layouts }: StylePreviewProps) {
  const layoutId = useId();
  const backgroundId = useId();
  const [picked, setPicked] = useState('');
  const [background, setBackground] = useState<Background | ''>('');
  const layout = layouts.find(({ id }) => id === picked) ?? layouts[0];
  const drawable = layout !== undefined && !problems.logo && problems.colours.size === 0;
  const body: PreviewBody | null = drawable
    ? {
        brandId: brand.brandId,
        layout: layout.id as PreviewBody['layout'],
        format: 'portrait',
        texts: exampleTexts(layout),
        look: lookOf(draft),
        ...(background === '' ? {} : { background }),
      }
    : null;
  const { picture, problem, pending } = usePreview({
    workspaceId: brand.workspaceId,
    body,
    styleVersion: 0,
  });
  return (
    <section
      aria-label={settingsText.settings_style_preview()}
      className="flex flex-col gap-3 lg:sticky lg:top-6"
    >
      <PictureFrame
        picture={picture}
        alt={settingsText.settings_style_preview_alt()}
        pending={pending}
        stale={problem !== null}
      >
        {problems.logo
          ? settingsText.settings_style_preview_no_logo()
          : body === null
            ? settingsText.settings_style_preview_fix()
            : null}
      </PictureFrame>
      {problem === null ? null : (
        <p role="status" className="text-destructive text-sm">
          {problemText(problem)}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={layoutId}>{settingsText.settings_style_preview_layout()}</Label>
          <Select
            id={layoutId}
            value={layout?.id ?? ''}
            onChange={(event) => setPicked(event.currentTarget.value)}
          >
            {layouts.map(({ id }) => (
              <option key={id} value={id}>
                {layoutName(id)}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={backgroundId}>{settingsText.settings_style_preview_background()}</Label>
          <Select
            id={backgroundId}
            value={background}
            onChange={(event) => setBackground(event.currentTarget.value as Background | '')}
          >
            <option value="">{settingsText.settings_style_preview_background_auto()}</option>
            {BACKGROUNDS.map((name) => (
              <option key={name} value={name}>
                {colourName(name)}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </section>
  );
}
