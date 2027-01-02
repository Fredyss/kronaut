import { ProviderIcon } from '../../../base/providers/icon.tsx';
import { networkBeside } from '../../../base/providers/ui.ts';
import { m } from '../../../i18n/post.ts';
import { Avatar } from './avatar.tsx';
import { Pieces } from './media.tsx';
import { ItemText, isTextless } from './parts.tsx';
import { Reel } from './reel.tsx';
import { type Assets, type Item, reelOf, type Version } from './versions.ts';

interface CardProps {
  readonly version: Version;
  readonly assets: Assets;
  readonly loading: boolean;
}

function Who({ version }: { readonly version: Version }) {
  const { provider, name, handle } = version;
  if (provider === null) return null;
  const second = handle ?? networkBeside(name, provider);
  return (
    <header className="flex items-center gap-2.5 px-4 py-3">
      <Avatar name={name} className="size-9" />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate font-semibold text-sm">{name}</p>
        {second === null ? null : (
          <p className="truncate text-[13px] text-muted-foreground">{second}</p>
        )}
      </div>
      <ProviderIcon provider={provider} className="size-4.5 text-muted-foreground" />
    </header>
  );
}

function titleOf({ destination }: Version): string | null {
  const title = destination?.settings.title;
  return typeof title === 'string' && title !== '' ? title : null;
}

function CardText({
  title,
  main,
}: {
  readonly title: string | null;
  readonly main: Item | undefined;
}) {
  const empty = main === undefined || isTextless(main.doc);
  return (
    <div className="flex flex-col gap-1 px-4 py-3.5 text-[15px] leading-normal">
      {title === null ? null : <p className="break-words font-semibold">{title}</p>}
      {empty ? (
        <p className="text-muted-foreground">{m.content_empty()}</p>
      ) : (
        <ItemText doc={main.doc} />
      )}
    </div>
  );
}

export function PostCard({ version, assets, loading }: CardProps) {
  const [main] = version.items;
  const title = titleOf(version);
  const text = <CardText title={title} main={main} />;
  const reel = reelOf(version, assets);
  if (reel !== null) {
    const label = main?.media[0]?.altText?.trim() || m.media_video({ position: 1 });
    return (
      <Reel key={reel.id} version={version} asset={reel} label={label} title={title} below={text} />
    );
  }
  const pieces =
    main === undefined ? null : <Pieces item={main} assets={assets} loading={loading} />;
  const pictureFirst = version.preview === 'media-grid' || version.preview === 'vertical-video';
  return (
    <div className="w-full overflow-hidden rounded-[1.25rem] border bg-background shadow-black/20 shadow-xl">
      <Who version={version} />
      {pictureFirst ? pieces : text}
      {pictureFirst ? text : pieces}
    </div>
  );
}
