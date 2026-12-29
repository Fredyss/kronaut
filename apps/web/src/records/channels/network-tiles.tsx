import { cn } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { type ReactNode, useId } from 'react';
import { ProviderIcon } from '../../base/providers/icon.tsx';
import { knownProviders, providerUi } from '../../base/providers/ui.ts';
import { m } from '../../i18n/channels.ts';
import { type NetworkSetup, type SetupPlace, setupPlace } from './network-setup.ts';
import type { Connectable, Connectables } from './queries.ts';

const NETWORK_APPS_GUIDE = 'https://docs.kronautai.com/self-hosting/network-apps';
const TILE =
  'flex w-full flex-1 flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center text-sm transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring';
const TEXT_LINK = 'underline underline-offset-4';

function TileFace({ provider }: { readonly provider: string }) {
  return (
    <>
      <ProviderIcon provider={provider} className="size-7" />
      <span className="font-medium">{providerUi(provider).name()}</span>
    </>
  );
}

function ConnectTile({
  provider,
  disabled,
  onPick,
}: {
  readonly provider: string;
  readonly disabled: boolean;
  onPick?(provider: string): void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={m.channels_connect_button({ name: providerUi(provider).name() })}
      onClick={() => onPick?.(provider)}
      className={cn(
        TILE,
        'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent',
      )}
    >
      <TileFace provider={provider} />
    </button>
  );
}

const SETUP_LABELS: Readonly<Record<SetupPlace, () => string>> = {
  guide: () => m.channels_setup_open_guide(),
  bot: () => m.channels_chat_own_apps(),
  'own-app': () => m.channels_setup_own_app(),
  'check-own-app': () => m.channels_setup_check_own_app(),
};

function SetupTile({ provider, place }: { readonly provider: string; readonly place: SetupPlace }) {
  const target =
    place === 'guide'
      ? ({ to: '/settings/networks/$provider', params: { provider } } as const)
      : ({ to: '/settings/workspace-apps' } as const);
  return (
    <Link {...target} className={TILE}>
      <TileFace provider={provider} />
      <span className={cn('text-muted-foreground text-xs', TEXT_LINK)}>
        {SETUP_LABELS[place]()}
      </span>
    </Link>
  );
}

function GoogleTerms() {
  return (
    <p className="flex flex-wrap justify-center gap-x-2 text-center text-muted-foreground text-xs">
      <a
        href="https://www.youtube.com/t/terms"
        target="_blank"
        rel="noreferrer"
        className={TEXT_LINK}
      >
        {m.channels_youtube_terms()}
      </a>
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noreferrer"
        className={TEXT_LINK}
      >
        {m.channels_google_privacy()}
      </a>
    </p>
  );
}

function SetupHint({
  guides,
  linked,
}: {
  readonly guides: NetworkSetup['guides'];
  readonly linked: boolean;
}) {
  if (guides === 'here') return m.channels_setup_here();
  if (guides === 'none') return linked ? m.channels_setup_ask_rest() : m.channels_setup_ask();
  return (
    <>
      {m.channels_setup_docs()}{' '}
      <a href={NETWORK_APPS_GUIDE} target="_blank" rel="noreferrer" className={TEXT_LINK}>
        {m.channels_setup_open_guide()}
      </a>
    </>
  );
}

interface TileGroupProps {
  readonly title: string;
  readonly hint?: ReactNode;
  readonly providers: readonly string[];
  tile(provider: string): ReactNode;
}

function TileGroup({ title, hint, providers, tile }: TileGroupProps) {
  const titleId = useId();
  if (providers.length === 0) return null;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h3 id={titleId} className="font-medium text-sm">
          {title}
        </h3>
        {hint === undefined ? null : <p className="text-muted-foreground text-sm">{hint}</p>}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {providers.map((provider) => (
          <li key={provider} className="flex flex-col gap-2">
            {tile(provider)}
            {provider === 'youtube' ? <GoogleTerms /> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

interface NetworkTilesProps {
  readonly available: readonly Connectable[];
  readonly connectPaths: Connectables['connectPaths'];
  readonly setup: NetworkSetup;
  readonly pending: boolean;
  onPick(provider: string): void;
}

export function NetworkTiles({
  available,
  connectPaths,
  setup,
  pending,
  onPick,
}: NetworkTilesProps) {
  const ready = new Set(available.map((option) => option.id));
  const providers = [...new Set([...knownProviders(), ...ready])];
  const missing = providers.filter((provider) => !ready.has(provider));
  const placeOf = (provider: string) => setupPlace(provider, { connectPaths }, setup);
  const linked = missing.some((provider) => placeOf(provider) !== null);
  return (
    <div className="flex flex-col gap-6">
      <TileGroup
        title={m.channels_ready()}
        providers={providers.filter((provider) => ready.has(provider))}
        tile={(provider) => <ConnectTile provider={provider} disabled={pending} onPick={onPick} />}
      />
      <TileGroup
        title={m.channels_not_set_up()}
        hint={<SetupHint guides={setup.guides} linked={linked} />}
        providers={missing}
        tile={(provider) => {
          const place = placeOf(provider);
          return place === null ? (
            <ConnectTile provider={provider} disabled />
          ) : (
            <SetupTile provider={provider} place={place} />
          );
        }}
      />
    </div>
  );
}
