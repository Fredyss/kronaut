import { useLocale } from '../../../../base/locale/context.ts';
import { m as composeText } from '../../../../i18n/compose.ts';
import type { ContentsState } from '../use-contents.ts';

function noteFor({ active, behind }: ContentsState, locale: string): string | null {
  if (active !== null) {
    return behind.some(({ id }) => id === active) ? composeText.compose_copy_behind() : null;
  }
  if (behind.length === 0) return null;
  const channels = new Intl.ListFormat(locale).format(behind.map((channel) => channel.displayName));
  return composeText.compose_copy_unchanged({ channels });
}

export function CopyNote({ state }: { readonly state: ContentsState }) {
  const { locale } = useLocale();
  return (
    <p role="status" className="text-amber-700 text-sm empty:-mt-3 dark:text-amber-400">
      {noteFor(state, locale)}
    </p>
  );
}
