import type { BrandImagesMakeResponse } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { type FormEvent, useState } from 'react';
import { refusedText } from '../../../base/api/write-failure.ts';
import { m } from '../../../base/locale/i18n.ts';
import { resetUnconfirmed, Unconfirmed } from '../../../base/ui/unconfirmed.tsx';
import { m as mediaText } from '../../../i18n/media.ts';
import { type ImageProblem, imageProblem } from '../../../records/brands/style/image-problem.ts';
import { PictureFrame } from '../../../records/brands/style/picture-frame.tsx';
import { type Preview, usePreview } from '../../../records/brands/style/preview.ts';
import type { Catalogue } from '../../../records/brands/style/styles.ts';
import {
  bodyOf,
  draftFrom,
  type ImageDraft,
  isComplete,
  type Note,
  previewOf,
  type Setup,
} from './draft.ts';
import { BrandChoice, LookChoices } from './look-choices.tsx';
import { problemText, textName } from './names.ts';
import { PhotoPicker } from './photo-picker.tsx';
import { usePhotoUpload } from './photo-upload.tsx';
import { TextFields } from './text-fields.tsx';
import { useMakeImage } from './writes.ts';

const PHOTO_CODES: ReadonlySet<string> = new Set([
  'photo_unknown',
  'photo_unreadable',
  'photo_damaged',
]);

function photoDamaged(preview: ReturnType<typeof usePreview>, problem: ImageProblem | null) {
  if (problem?.code === 'photo_damaged') return true;
  return preview.picture === null || preview.pending || problem !== null ? null : false;
}

interface ImageFormProps {
  readonly workspaceId: string;
  readonly brands: readonly { readonly id: string; readonly name: string }[];
  readonly catalogue: Catalogue;
  readonly note: Note | null;
  readonly setupOf: (draft: ImageDraft) => Setup | null;
  onMade(made: BrandImagesMakeResponse): void;
  onCancel(): void;
}

function PreviewSide({
  preview,
  problem,
}: {
  readonly preview: Preview;
  readonly problem: ImageProblem | null;
}) {
  const elsewhere = problem === null || problem.textId !== null || PHOTO_CODES.has(problem.code);
  return (
    <section
      aria-label={mediaText.media_brand_preview()}
      className="flex flex-col gap-3 md:sticky md:top-0"
    >
      <PictureFrame
        picture={preview.picture}
        alt={mediaText.media_brand_preview_alt()}
        pending={preview.pending}
        stale={problem !== null}
      >
        {preview.pending ? m.loading() : null}
      </PictureFrame>
      {elsewhere ? null : (
        <p role="status" className="text-destructive text-sm">
          {problemText(problem)}
        </p>
      )}
    </section>
  );
}

interface LostBrandProps {
  readonly brands: ImageFormProps['brands'];
  onPick(brandId: string): void;
  onCancel(): void;
}

function LostBrand({ brands, onPick, onCancel }: LostBrandProps) {
  return (
    <div className="flex flex-col gap-4">
      <p role="status" className="text-sm">
        {mediaText.media_brand_gone()}
      </p>
      <BrandChoice brands={brands} value={null} onPick={onPick} />
      <Button type="button" variant="ghost" className="self-end" onClick={onCancel}>
        {m.inbox_cancel()}
      </Button>
    </div>
  );
}

function useImageForm({ workspaceId, note, setupOf, onMade }: ImageFormProps) {
  const [draft, setDraft] = useState(() => {
    const start = draftFrom(note);
    return { ...start, brandId: start.brandId ?? setupOf(start)?.style.brandId ?? null };
  });
  const make = useMakeImage(workspaceId, onMade);
  const setup = setupOf(draft);
  const body = setup === null ? null : bodyOf(draft, setup);
  const preview = usePreview({
    workspaceId,
    body:
      setup === null || body === null
        ? null
        : previewOf(body, setup, (id) => textName(setup.layout.id, id)),
    styleVersion: setup?.style.version ?? 0,
  });
  const change = (part: Partial<ImageDraft>) => {
    if (make.isError) make.reset();
    resetUnconfirmed(make);
    setDraft((current) => ({ ...current, ...part }));
  };
  const upload = usePhotoUpload(workspaceId, (photoId) => change({ photoId }));
  const refused = refusedText(make.failure) === null ? null : make.error;
  const problem = refused === null ? preview.problem : imageProblem(refused);
  return { draft, setup, body, make, preview, problem, change, upload };
}

export function ImageForm(props: ImageFormProps) {
  const { workspaceId, brands, catalogue, note, onCancel } = props;
  const { draft, setup, body, make, preview, problem, change, upload } = useImageForm(props);
  const [brandAsked, setBrandAsked] = useState(false);
  if (setup === null || body === null) {
    const pick = (brandId: string) => {
      setBrandAsked(true);
      change({ brandId, background: null });
    };
    return <LostBrand brands={brands} onPick={pick} onCancel={onCancel} />;
  }
  const { layout } = setup;
  const waiting = make.isPending || upload.uploading;
  const ready = isComplete(body, setup) && !waiting && preview.problem?.textId == null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (ready) make.mutate(body);
  };
  const textError =
    problem?.textId == null ? null : { textId: problem.textId, text: problemText(problem) };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_17rem]">
        <fieldset disabled={make.isPending} className="flex min-w-0 flex-col gap-4">
          <LookChoices
            draft={draft}
            setup={setup}
            brands={brands}
            formats={catalogue.formats}
            brandAsked={brandAsked}
            onChange={change}
          />
          <TextFields
            layout={layout}
            texts={draft.texts}
            error={textError}
            onChange={(id, value) => change({ texts: { ...draft.texts, [id]: value } })}
          />
          {layout.photo === 'none' ? null : (
            <PhotoPicker
              workspaceId={workspaceId}
              upload={upload}
              photoId={draft.photoId}
              required={layout.photo === 'required'}
              error={
                problem !== null && PHOTO_CODES.has(problem.code) ? problemText(problem) : null
              }
              damaged={photoDamaged(preview, problem)}
              onChange={(photoId) => change({ photoId })}
            />
          )}
        </fieldset>
        <PreviewSide preview={preview} problem={problem} />
      </div>
      {note?.agentWords === true ? (
        <p className="text-muted-foreground text-sm">{mediaText.media_brand_agent_words()}</p>
      ) : null}
      <Unconfirmed write={make} blocked={upload.uploading} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          {m.inbox_cancel()}
        </Button>
        <Button type="submit" disabled={!ready}>
          {make.isPending ? mediaText.media_brand_submitting() : mediaText.media_brand_submit()}
        </Button>
      </div>
    </form>
  );
}
