import { cn, Input, Label, Textarea } from '@kronaut/ui';
import { useId } from 'react';
import { m as mediaText } from '../../../i18n/media.ts';
import type { Layout } from '../../../records/brands/style/styles.ts';
import { lengthOf } from './draft.ts';
import { textName } from './names.ts';

const LONG_TEXT = 80;

interface TextError {
  readonly textId: string;
  readonly text: string;
}

interface TextFieldsProps {
  readonly layout: Layout;
  readonly texts: Readonly<Record<string, string>>;
  readonly error: TextError | null;
  onChange(textId: string, value: string): void;
}

interface OneTextProps {
  readonly label: string;
  readonly value: string;
  readonly maxLength: number;
  readonly error: string | null;
  onChange(value: string): void;
}

function OneText({ label, value, maxLength, error, onChange }: OneTextProps) {
  const id = useId();
  const countId = useId();
  const errorId = useId();
  const field = {
    id,
    value,
    'aria-invalid': error !== null,
    'aria-describedby': error === null ? countId : `${errorId} ${countId}`,
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        <span
          id={countId}
          className={cn(
            'text-muted-foreground text-xs tabular-nums',
            error !== null && 'text-destructive',
          )}
        >
          {`${lengthOf(value)}/${maxLength}`}
        </span>
      </div>
      {maxLength > LONG_TEXT ? (
        <Textarea {...field} rows={2} onChange={(event) => onChange(event.currentTarget.value)} />
      ) : (
        <Input {...field} onChange={(event) => onChange(event.currentTarget.value)} />
      )}
      {error === null ? null : (
        <p id={errorId} role="status" className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextFields({ layout, texts, error, onChange }: TextFieldsProps) {
  return layout.texts.map(({ id, required, maxLength }) => {
    const name = textName(layout.id, id);
    return (
      <OneText
        key={id}
        label={required ? name : mediaText.media_brand_optional({ label: name })}
        value={texts[id] ?? ''}
        maxLength={maxLength}
        error={
          lengthOf(texts[id] ?? '') > maxLength
            ? mediaText.media_brand_text_long({ limit: maxLength })
            : error?.textId === id
              ? error.text
              : null
        }
        onChange={(value) => onChange(id, value)}
      />
    );
  });
}
