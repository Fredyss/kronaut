import { Input, Label } from '@kronaut/ui';
import { useId, useState } from 'react';
import { useLocale } from '../../../../base/locale/context.ts';
import { m as composeText } from '../../../../i18n/compose.ts';
import {
  finishedTags,
  invalidTags,
  parseTags,
  TAG_MAX,
  TAGS_MAX,
  tagsLength,
  tagsProblems,
} from './tags.ts';

const SEPARATOR = ', ';

function TagsErrors({ tags, id }: { readonly tags: readonly string[]; readonly id: string }) {
  const { locale } = useLocale();
  const { tooLong, longTag, shortTag, forbidden } = tagsProblems(tags);
  const max = new Intl.NumberFormat(locale).format(TAG_MAX);
  const chars = new Intl.ListFormat(locale, { type: 'disjunction' }).format(['<', '>']);
  return (
    <ul id={id} className="flex flex-col gap-0.5 break-words text-destructive text-xs">
      {tooLong ? <li>{composeText.compose_youtube_tags_too_long()}</li> : null}
      {longTag === null ? null : (
        <li>{composeText.compose_youtube_tag_too_long({ tag: longTag, max })}</li>
      )}
      {shortTag === null ? null : (
        <li>{composeText.compose_youtube_tag_too_short({ tag: shortTag })}</li>
      )}
      {forbidden ? <li>{composeText.compose_youtube_tags_chars({ chars })}</li> : null}
    </ul>
  );
}

interface TagsFieldProps {
  readonly value: readonly string[];
  readonly pending: boolean;
  onChange(value: readonly string[]): void;
}

export function TagsField({ value, pending, onChange }: TagsFieldProps) {
  const id = useId();
  const hintId = useId();
  const countId = useId();
  const errorsId = useId();
  const { locale } = useLocale();
  const format = (count: number) => new Intl.NumberFormat(locale).format(count);
  const [typed, setTyped] = useState('');
  const [focused, setFocused] = useState(false);
  const stored = value.join(SEPARATOR);
  const shown = parseTags(typed).join(SEPARATOR) === stored ? typed : stored;
  const length = tagsLength(value);
  const judged = focused ? finishedTags(shown) : value;
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{composeText.compose_youtube_tags()}</Label>
      <Input
        id={id}
        value={shown}
        disabled={pending}
        aria-invalid={invalidTags(judged)}
        aria-describedby={`${hintId} ${countId} ${errorsId}`}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => {
          setTyped(event.currentTarget.value);
          onChange(parseTags(event.currentTarget.value));
        }}
      />
      <div className="flex items-start justify-between gap-2">
        <p id={hintId} className="text-muted-foreground text-xs">
          {composeText.compose_youtube_tags_hint()}
        </p>
        <span
          id={countId}
          className={
            length > TAGS_MAX
              ? 'shrink-0 text-destructive text-xs'
              : 'shrink-0 text-muted-foreground text-xs'
          }
        >
          {composeText.compose_youtube_title_count({
            count: format(length),
            max: format(TAGS_MAX),
          })}
        </span>
      </div>
      <TagsErrors tags={judged} id={errorsId} />
    </div>
  );
}
