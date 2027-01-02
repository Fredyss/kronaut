import { Button } from '@kronaut/ui';
import { flushSync } from 'react-dom';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { GroupPreset, StarterNote as Note } from './group-preset.ts';

interface StarterNoteProps {
  readonly preset: GroupPreset;
  readonly pending: boolean;
  onAnswered(): void;
}

const MESSAGES = {
  ask: composeText.compose_starter_ask,
  failed: composeText.compose_starter_failed,
  filled: composeText.compose_starter_filled,
};

type Question = Exclude<Note, { readonly kind: 'filled' }>;

function Answers({
  preset,
  question,
  pending,
  onAnswered,
}: StarterNoteProps & { readonly question: Question }) {
  const { group } = question;
  const answer = (act: () => void) => () => {
    flushSync(act);
    onAnswered();
  };
  const yes = () =>
    question.kind === 'ask' ? preset.replace(group, question.doc) : preset.retry(group);
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={answer(yes)}>
        {question.kind === 'ask' ? composeText.compose_starter_replace() : m.write_retry()}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={answer(() => preset.keep(group))}
      >
        {composeText.compose_starter_keep()}
      </Button>
    </div>
  );
}

export function StarterNote(props: StarterNoteProps) {
  const { note } = props.preset;
  const question = note === null || note.kind === 'filled' ? null : note;
  return (
    <div
      className={
        question === null ? 'sr-only' : 'flex flex-col items-start gap-3 rounded-xl border p-4'
      }
    >
      <p role="status" className="wrap-anywhere text-sm">
        {note === null ? null : MESSAGES[note.kind]({ name: note.group.name })}
      </p>
      {question === null ? null : <Answers {...props} question={question} />}
    </div>
  );
}
