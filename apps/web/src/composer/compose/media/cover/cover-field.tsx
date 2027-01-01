import { Button, cn } from '@kronaut/ui';
import { type ChangeEvent, type RefObject, useId, useRef, useState } from 'react';
import { useLocale } from '../../../../base/locale/context.ts';
import { m } from '../../../../base/locale/i18n.ts';
import { VideoCoverImage, type VideoCoverPicture } from '../../../../base/ui/video-cover.tsx';
import { m as composeText } from '../../../../i18n/compose.ts';
import type { Channel } from '../../../../records/channels/queries.ts';
import type { Cover, PickedImage } from '../../content/contents.ts';
import { AgainButton } from '../again-button.tsx';
import { IMAGE_TYPES } from '../media.ts';
import { AiField } from '../media-fields.tsx';
import type { VideoSlot } from '../use-media.ts';
import { goneFile } from '../use-video.ts';
import { LibraryPicker } from './library-picker.tsx';
import { MomentPicker } from './moment-picker.tsx';

export type CoverChannels = Readonly<Record<'kronaut' | 'person' | 'nobody', readonly Channel[]>>;

export function pictureOf(cover: Cover): VideoCoverPicture {
  if (cover.kind === 'moment') return cover;
  const { thumb, damaged } = cover.image;
  return { kind: 'image', url: thumb, note: damaged ? m.file_damaged() : null };
}

function ChannelNotes({ channels }: { readonly channels: CoverChannels }) {
  const { locale } = useLocale();
  const format = new Intl.ListFormat(locale);
  const names = (list: readonly Channel[]) => format.format(list.map((c) => c.displayName));
  const { kronaut, person, nobody } = channels;
  const notes = [
    ...(kronaut.length === 0
      ? []
      : [composeText.compose_cover_shown_on({ channels: names(kronaut) })]),
    ...(person.length === 0
      ? []
      : [composeText.compose_cover_by_hand_on({ channels: names(person) })]),
    ...(nobody.length === 0 ? [] : [composeText.compose_cover_not_on({ channels: names(nobody) })]),
  ];
  if (notes.length === 0) return null;
  return (
    <ul className="flex flex-col gap-0.5 text-muted-foreground text-xs">
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
  );
}

interface PutBackProps {
  readonly image: PickedImage;
  readonly disabled: boolean;
  onReplace(file: File): void;
}

function PutBack({ image, disabled, onReplace }: PutBackProps) {
  if (!image.damaged && image.replaced !== true) return null;
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      {image.damaged ? (
        <p>{composeText.compose_cover_damaged()}</p>
      ) : (
        <p role="status">{composeText.compose_cover_replaced()}</p>
      )}
      <AgainButton disabled={disabled} onReplace={onReplace} />
    </div>
  );
}

type Panel = 'moment' | 'library' | null;
type Openers = Readonly<Record<'moment' | 'library', RefObject<HTMLButtonElement | null>>>;

interface ChoicesProps {
  readonly panel: Panel;
  readonly disabled: boolean;
  readonly moments: boolean;
  readonly openers: Openers;
  onPanel(panel: Panel): void;
  onFile(file: File): void;
}

function Choices({ panel, disabled, moments, openers, onPanel, onFile }: ChoicesProps) {
  const input = useRef<HTMLInputElement>(null);
  const picked = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file !== undefined) onFile(file);
  };
  const toggle = (target: 'moment' | 'library', label: string) => (
    <Button
      ref={openers[target]}
      type="button"
      size="sm"
      variant="outline"
      aria-expanded={panel === target}
      disabled={disabled}
      onClick={() => onPanel(panel === target ? null : target)}
    >
      {label}
    </Button>
  );
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        aria-label={composeText.compose_cover_upload()}
        hidden
        onChange={picked}
      />
      {moments ? toggle('moment', composeText.compose_cover_moment()) : null}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {composeText.compose_cover_upload()}
      </Button>
      {toggle('library', composeText.compose_cover_library())}
    </>
  );
}

interface CoverFieldProps {
  readonly workspaceId: string;
  readonly video: VideoSlot;
  readonly channels: CoverChannels;
  readonly disabled: boolean;
}

interface OpenPanelProps extends Pick<CoverFieldProps, 'workspaceId' | 'video'> {
  readonly panel: Panel;
  onClose(from: 'moment' | 'library'): void;
}

function OpenPanel({ panel, workspaceId, video, onClose }: OpenPanelProps) {
  if (panel === null) return null;
  const { cover, pickImage, pickMoment } = video.cover;
  const close = () => onClose(panel);
  if (panel === 'library') {
    return (
      <LibraryPicker
        workspaceId={workspaceId}
        onPick={(picked) => {
          pickImage(picked);
          close();
        }}
        onClose={close}
      />
    );
  }
  return (
    <MomentPicker
      workspaceId={workspaceId}
      entry={video.entry}
      startMs={cover?.kind === 'moment' ? cover.atMs : 0}
      onPick={(atMs, source) => {
        pickMoment(atMs, source);
        close();
      }}
      onClose={close}
    />
  );
}

export function CoverField({ workspaceId, video, channels, disabled }: CoverFieldProps) {
  const titleId = useId();
  const [panel, setPanel] = useState<Panel>(null);
  const { cover, problem, pickFile, putBack, setAi, remove } = video.cover;
  const openers: Openers = {
    moment: useRef<HTMLButtonElement>(null),
    library: useRef<HTMLButtonElement>(null),
  };
  // The button in use goes away with the panel, so the keyboard goes back to the one that opened it.
  const close = (from: 'moment' | 'library') => {
    setPanel(null);
    openers[from].current?.focus();
  };
  const image = cover?.kind === 'image' ? cover.image : null;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="font-medium text-sm">
          {m.cover_title()}
        </h3>
        {cover === null ? (
          <p className="text-muted-foreground text-xs">{composeText.compose_cover_hint()}</p>
        ) : null}
        <ChannelNotes channels={channels} />
      </div>
      {image === null ? null : <PutBack image={image} disabled={disabled} onReplace={putBack} />}
      {cover === null ? null : (
        <VideoCoverImage
          picture={pictureOf(cover)}
          label={composeText.compose_cover_chosen()}
          className={cn('h-32 max-w-full self-start rounded-md bg-muted object-contain text-xs')}
        />
      )}
      {image === null ? null : (
        <AiField
          label={composeText.compose_cover_ai()}
          hint={composeText.compose_ai_generated_hint()}
          checked={image.aiGenerated}
          disabled={disabled || image.file === null}
          onChange={(value) => setAi(image.id, value)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <Choices
          panel={panel}
          disabled={disabled}
          moments={goneFile(video.entry) === null}
          openers={openers}
          onPanel={setPanel}
          onFile={(file) => {
            setPanel(null);
            pickFile(file);
          }}
        />
        {cover === null ? null : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => {
              remove();
              (openers.moment.current ?? openers.library.current)?.focus();
            }}
          >
            {composeText.compose_cover_remove()}
          </Button>
        )}
      </div>
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      <OpenPanel
        panel={disabled ? null : panel}
        workspaceId={workspaceId}
        video={video}
        onClose={close}
      />
    </section>
  );
}
