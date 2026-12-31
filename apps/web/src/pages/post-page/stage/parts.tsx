import { cn } from '@kronaut/ui';
import { useLocale } from '../../../base/locale/context.ts';
import { minutesText } from '../../../base/locale/minutes.ts';
import { m } from '../../../i18n/post.ts';
import { docParagraphs } from '../../../records/posts/doc.ts';
import { MediaFacts, Pieces } from './media.tsx';
import type { Assets, Item } from './versions.ts';

export function ItemText({
  doc,
  className,
}: {
  readonly doc: unknown;
  readonly className?: string;
}) {
  return (
    <div className={cn('flex flex-col whitespace-pre-wrap break-words', className)}>
      {docParagraphs(doc).map((paragraph) => (
        <p key={paragraph.key} className="min-h-[1lh]">
          {paragraph.text}
        </p>
      ))}
    </div>
  );
}

export function isTextless(doc: unknown): boolean {
  return docParagraphs(doc).every((paragraph) => paragraph.text.trim() === '');
}

export function itemLabel({ role, position }: Item): string | null {
  if (role === 'thread') return m.item_reply({ position });
  return role === 'comment' ? m.item_first_comment() : null;
}

interface PartsProps {
  readonly workspaceId: string;
  readonly items: readonly Item[];
  readonly assets: Assets;
  readonly loading: boolean;
}

interface BodyProps extends Omit<PartsProps, 'items'> {
  readonly item: Item;
}

function Body({ workspaceId, item, assets, loading }: BodyProps) {
  return (
    <>
      <ItemText doc={item.doc} className="text-sm" />
      {item.media.length === 0 ? null : (
        <div className="overflow-hidden rounded-lg">
          <Pieces item={item} assets={assets} loading={loading} />
        </div>
      )}
      <MediaFacts workspaceId={workspaceId} item={item} assets={assets} loading={loading} />
    </>
  );
}

export function Parts({ workspaceId, items, assets, loading }: PartsProps) {
  const { locale } = useLocale();
  return items.map((item) => {
    const label = itemLabel(item);
    const body = <Body workspaceId={workspaceId} item={item} assets={assets} loading={loading} />;
    if (label === null) {
      return (
        <div key={item.position} className="flex flex-col gap-2">
          {body}
        </div>
      );
    }
    return (
      <section
        key={item.position}
        aria-label={label}
        className="flex flex-col gap-2 border-t pt-3 text-sm"
      >
        <div className="flex flex-wrap gap-x-2 text-[13px] text-muted-foreground">
          <h3 className="font-medium">{label}</h3>
          {item.delayMinutes == null ? null : (
            <p>{m.item_delay({ time: minutesText(locale, item.delayMinutes) })}</p>
          )}
        </div>
        {body}
      </section>
    );
  });
}
