import { m } from '../../locale/i18n.ts';

const MUSIC_USAGE = 'https://www.tiktok.com/legal/page/global/music-usage-confirmation/en';
const BRANDED_POLICY = 'https://www.tiktok.com/legal/page/global/bc-policy/en';
const LINK = 'underline underline-offset-4';

export function ConsentNotice({ branded }: { readonly branded: boolean }) {
  return (
    <div className="flex flex-col gap-1 text-muted-foreground text-xs">
      <p>{branded ? m.tiktok_branded_consent() : m.tiktok_music_consent()}</p>
      <p className="flex flex-wrap gap-x-3">
        {branded ? (
          <a href={BRANDED_POLICY} target="_blank" rel="noreferrer" className={LINK}>
            {m.tiktok_branded_link()}
          </a>
        ) : null}
        <a href={MUSIC_USAGE} target="_blank" rel="noreferrer" className={LINK}>
          {m.tiktok_music_link()}
        </a>
      </p>
      <p>{m.tiktok_processing()}</p>
    </div>
  );
}
