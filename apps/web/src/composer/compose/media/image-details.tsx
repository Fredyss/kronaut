import { Button } from '@kronaut/ui';
import { useRef } from 'react';
import { m } from '../../../base/locale/i18n.ts';
import { Icon } from '../../../base/ui/icon.tsx';
import { m as composeText } from '../../../i18n/compose.ts';
import type { PickedImage } from '../content/contents.ts';
import { IMAGE_TYPES, MAX_ALT_TEXT } from './media.ts';
import { AiField, AltField } from './media-fields.tsx';

interface ImageDetailsProps {
  readonly id: string;
  readonly image: PickedImage;
  readonly index: number;
  readonly count: number;
  readonly disabled: boolean;
  readonly onAlt: (value: string) => void;
  readonly onAi: (value: boolean) => void;
  readonly onMove: (offset: -1 | 1) => void;
  readonly onRemove: () => void;
  readonly onReplace: (file: File) => void;
}

export function againId(detailsId: string): string {
  return `${detailsId}-again`;
}

type AgainProps = Pick<ImageDetailsProps, 'id' | 'image' | 'disabled' | 'onReplace'>;

function Again({ id, image, disabled, onReplace }: AgainProps) {
  const input = useRef<HTMLInputElement>(null);
  if (!image.damaged && image.replaced !== true) return null;
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      {image.damaged ? (
        <p>{composeText.compose_image_damaged()}</p>
      ) : (
        <p role="status">{composeText.compose_image_replaced()}</p>
      )}
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file !== undefined) onReplace(file);
        }}
      />
      <Button
        id={againId(id)}
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {composeText.compose_image_again()}
      </Button>
    </div>
  );
}

function MoveButtons({ index, count, disabled, onMove }: Omit<ImageDetailsProps, 'image'>) {
  const position = index + 1;
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={disabled || index === 0}
        aria-label={composeText.compose_image_move_up({ position })}
        onClick={() => onMove(-1)}
      >
        <Icon>
          <path d="M19 12H5m6-6-6 6 6 6" />
        </Icon>
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        disabled={disabled || index === count - 1}
        aria-label={composeText.compose_image_move_down({ position })}
        onClick={() => onMove(1)}
      >
        <Icon>
          <path d="M5 12h14m-6-6 6 6-6 6" />
        </Icon>
      </Button>
    </>
  );
}

export function ImageDetails(props: ImageDetailsProps) {
  const { id, image, index, count, disabled, onAlt, onAi, onRemove, onReplace } = props;
  const position = index + 1;
  return (
    <div id={id} className="flex flex-col gap-4 rounded-xl bg-secondary p-4">
      <Again id={id} image={image} disabled={disabled} onReplace={onReplace} />
      <AltField
        label={composeText.compose_alt_text_label({ position })}
        hint={composeText.compose_alt_text_hint({ count: MAX_ALT_TEXT })}
        value={image.altText}
        disabled={disabled}
        onChange={onAlt}
      />
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <AiField
          label={composeText.compose_ai_generated_label({ position })}
          hint={composeText.compose_ai_generated_hint()}
          checked={image.aiGenerated}
          disabled={disabled || image.file === null}
          onChange={onAi}
        />
        <div className="-my-1.5 -mr-2.5 ml-auto flex items-center gap-1">
          {count > 1 ? <MoveButtons {...props} /> : null}
          <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={onRemove}>
            {m.compose_image_remove()}
          </Button>
        </div>
      </div>
    </div>
  );
}
