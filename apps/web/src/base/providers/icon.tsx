import { cn } from '@kronaut/ui';
import sprite from './networks.svg';
import { knownProviders, providerUi } from './ui.ts';

export function ProviderIcon({
  provider,
  className = 'size-4',
}: {
  readonly provider: string;
  readonly className?: string;
}) {
  if (!knownProviders().includes(provider)) {
    return (
      <span
        aria-hidden="true"
        className={cn('shrink-0 rounded-full', providerUi(provider).badge, className)}
      />
    );
  }
  return (
    <svg fill="currentColor" aria-hidden="true" className={cn('shrink-0', className)}>
      <use href={`${sprite}#${provider}`} />
    </svg>
  );
}

interface ChannelAvatarProps {
  readonly provider: string;
  readonly name: string;
  readonly locale: string;
}

export function ChannelAvatar({ provider, name, locale }: ChannelAvatarProps) {
  const [first] = new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(name.trim());
  return (
    <span className="relative shrink-0" aria-hidden="true">
      <span className="flex size-9 items-center justify-center rounded-full bg-accent font-semibold text-sm">
        {first?.segment.toLocaleUpperCase(locale) ?? '?'}
      </span>
      <span className="absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full bg-background text-foreground">
        <ProviderIcon provider={provider} className="size-3" />
      </span>
    </span>
  );
}
