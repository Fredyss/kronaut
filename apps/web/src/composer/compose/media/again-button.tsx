import { Button } from '@kronaut/ui';
import { useRef } from 'react';
import { m as composeText } from '../../../i18n/compose.ts';
import { IMAGE_TYPES } from './media.ts';

interface AgainButtonProps {
  readonly id?: string;
  readonly disabled: boolean;
  onReplace(file: File): void;
}

export function AgainButton({ id, disabled, onReplace }: AgainButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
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
        id={id}
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        {composeText.compose_image_again()}
      </Button>
    </>
  );
}
