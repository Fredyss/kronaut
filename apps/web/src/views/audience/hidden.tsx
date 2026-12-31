import { m } from '../../base/locale/i18n.ts';
import type { AudienceComment } from './queries.ts';

export function Hidden({ warnings }: Pick<AudienceComment, 'warnings'>) {
  if (warnings === null) return null;
  const { hiddenCharacters, hiddenText, textDirection } = warnings;
  return (
    <ul role="note" className="rounded-md border border-waiting px-3 py-2 text-sm">
      {hiddenCharacters === 0 ? null : <li>{m.warning_hidden({ count: hiddenCharacters })}</li>}
      {hiddenText === null ? null : <li>{m.warning_hidden_text({ text: hiddenText })}</li>}
      {textDirection ? <li>{m.warning_direction()}</li> : null}
    </ul>
  );
}
