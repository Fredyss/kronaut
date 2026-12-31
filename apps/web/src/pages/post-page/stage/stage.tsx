import { useState } from 'react';
import { useLocale } from '../../../base/locale/context.ts';
import { providerUi } from '../../../base/providers/ui.ts';
import { VideoCover } from '../../../base/ui/video-cover.tsx';
import { m } from '../../../i18n/post.ts';
import { PostCard } from './card.tsx';
import { MediaFacts } from './media.tsx';
import { itemLabel, Parts } from './parts.tsx';
import { NetworkTabs } from './tabs.tsx';
import { type Assets, type Item, reelOf, type Version } from './versions.ts';

// The picture fills the view, so what follows it is named up here before anyone decides.
function Below({ items }: { readonly items: readonly Item[] }) {
  const { locale } = useLocale();
  if (items.length === 0) return null;
  const parts = new Intl.ListFormat(locale).format(items.flatMap((item) => itemLabel(item) ?? []));
  return (
    <p className="-mt-2 text-center text-[13px] text-muted-foreground">
      {m.content_below({ parts })}
    </p>
  );
}

interface MainCoverProps {
  readonly version: Version;
  readonly assets: Assets;
}

function MainCover({ version, assets }: MainCoverProps) {
  const video = version.items[0]?.media.find((media) => media.cover);
  if (!video?.cover) return null;
  const url = assets.get(video.cover.mediaId)?.previewUrl ?? null;
  const network = version.provider === null ? null : providerUi(version.provider).name();
  const use = version.coverUse(assets.get(video.mediaId));
  return <VideoCover picture={{ kind: 'image', url }} use={use} network={network} />;
}

interface StageProps {
  readonly workspaceId: string;
  readonly versions: readonly Version[];
  readonly assets: Assets;
  readonly loading: boolean;
}

export function Stage({ workspaceId, versions, assets, loading }: StageProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const version = versions.find(({ id }) => id === picked) ?? versions[0];
  if (version === undefined) return null;
  const [main, ...rest] = version.items;
  return (
    <div className="flex min-h-full flex-col items-center gap-5 px-4 py-5">
      {version.provider === null ? null : (
        <NetworkTabs versions={versions} current={version.id} onPick={setPicked} />
      )}
      <Below items={rest} />
      <article
        key={version.id}
        aria-label={
          version.provider === null ? undefined : m.content_label({ channel: version.name })
        }
        className="my-auto flex w-full max-w-[27rem] lg:max-w-[min(27rem,max(23rem,calc((100svh-21rem)*0.8)))] flex-col gap-4 transition duration-200 starting:translate-y-2 starting:opacity-40 motion-reduce:transition-none"
      >
        <PostCard version={version} assets={assets} loading={loading} />
        {main === undefined ? null : (
          <div className={reelOf(version, assets) === null ? undefined : 'text-center'}>
            <MediaFacts workspaceId={workspaceId} item={main} assets={assets} loading={loading} />
          </div>
        )}
        {loading ? null : <MainCover version={version} assets={assets} />}
        <Parts workspaceId={workspaceId} items={rest} assets={assets} loading={loading} />
      </article>
    </div>
  );
}
