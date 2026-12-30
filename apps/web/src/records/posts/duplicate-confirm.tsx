import { Button } from '@kronaut/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';

interface ConfirmProps {
  readonly pending: boolean;
  onConfirm(): void;
  onClose(): void;
}

// Asked wherever a person sends or schedules a post that may already be live (ADR-0108).
export function DuplicateConfirm({ pending, onConfirm, onClose }: ConfirmProps) {
  const [ticked, setTicked] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const boxId = useId();
  useEffect(() => box.current?.focus(), []);
  return (
    <fieldset
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose();
      }}
      className="flex flex-col gap-3 rounded-lg border border-destructive/40 p-3 text-sm"
    >
      <legend className="float-left font-medium">{m.duplicate_title()}</legend>
      <p className="text-muted-foreground">{m.duplicate_body()}</p>
      <div className="flex items-center gap-2">
        <input
          ref={box}
          id={boxId}
          type="checkbox"
          checked={ticked}
          onChange={(event) => setTicked(event.currentTarget.checked)}
          className="size-4 accent-primary"
        />
        <label htmlFor={boxId}>{m.duplicate_ack()}</label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={!ticked || pending}
          onClick={onConfirm}
        >
          {m.duplicate_confirm()}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          {m.inbox_confirm_back()}
        </Button>
      </div>
    </fieldset>
  );
}
