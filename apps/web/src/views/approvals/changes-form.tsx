import { Button, Label, Textarea } from '@kronaut/ui';
import { type FormEvent, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { m as postText } from '../../i18n/post.ts';

const NOTE_MAX = 5000;

interface ChangesFormProps {
  readonly busy: boolean;
  saveNote(note: string): Promise<unknown>;
  onSend(): void;
  onClose(): void;
}

export function ChangesForm({ busy, saveNote, onSend, onClose }: ChangesFormProps) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const saved = useRef<string | null>(null);
  const pending = busy || saving;
  const send = async (note: string) => {
    setFailed(false);
    if (note !== '' && saved.current !== note) {
      setSaving(true);
      try {
        await saveNote(note);
        saved.current = note;
      } catch {
        setFailed(true);
        return;
      } finally {
        setSaving(false);
      }
    }
    onSend();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    void send(String(new FormData(event.currentTarget).get('note') ?? '').trim());
  };
  return (
    <form className="flex flex-col gap-2 pb-6.5 md:pb-3 lg:pb-5" onSubmit={submit}>
      <Label htmlFor={id}>{postText.changes_label()}</Label>
      <Textarea
        id={id}
        name="note"
        rows={3}
        maxLength={NOTE_MAX}
        autoFocus
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
        {postText.changes_hint()}
      </p>
      {failed ? (
        <p role="alert" className="text-destructive text-sm">
          {postText.changes_note_failed()}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" disabled={pending} onClick={onClose}>
          {m.inbox_confirm_back()}
        </Button>
        <Button type="submit" disabled={pending}>
          {postText.approval_request_changes()}
        </Button>
      </div>
    </form>
  );
}
