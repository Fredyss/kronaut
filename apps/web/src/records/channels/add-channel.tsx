import { Button, cn, trapTab } from '@kronaut/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { knownProviders, providerUi } from '../../base/providers/ui.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { ChatConnectForm } from './chat-connect.tsx';
import { ConnectForm, type ConnectRequest } from './connect-option.tsx';
import { OwnAppsLink } from './own-apps-link.tsx';
import { type Connectable, type Connectables, connectsByChat } from './queries.ts';

export interface AddChannelProps {
  readonly workspaceId: string;
  readonly available: readonly Connectable[];
  readonly connectPaths: Connectables['connectPaths'];
  readonly initial: string | null;
  readonly pending: boolean;
  readonly connect: (request: ConnectRequest) => void;
  readonly errorFor: (provider: string) => string | null;
  onClose(): void;
}

function needsForm(option: Connectable | undefined): boolean {
  if (option === undefined) return false;
  return option.instance || option.loginHint || option.connect === 'chat';
}

interface TileProps {
  readonly provider: string;
  readonly available: boolean;
  readonly chat: boolean;
  readonly pending: boolean;
  onPick(provider: string): void;
}

function Tile({ provider, available, chat, pending, onPick }: TileProps) {
  const ui = providerUi(provider);
  const noteId = useId();
  const name = ui.name();
  return (
    <li className="flex flex-col gap-2">
      <button
        type="button"
        disabled={!available || pending}
        aria-label={m.channels_connect_button({ name })}
        aria-describedby={available ? undefined : noteId}
        onClick={() => onPick(provider)}
        className="flex w-full flex-1 flex-col items-center gap-2 rounded-xl border p-4 text-center text-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
      >
        <span
          aria-hidden="true"
          className={cn(
            'grid size-10 place-items-center rounded-full font-semibold',
            ui.badge,
            ui.badge === 'bg-foreground' ? 'text-background' : 'text-white',
          )}
        >
          {name.slice(0, 1)}
        </span>
        <span className="font-medium">{name}</span>
        {available ? null : (
          <span id={noteId} className="text-muted-foreground text-xs">
            {m.channels_not_set_up()}
          </span>
        )}
      </button>
      {provider === 'youtube' ? <GoogleTerms /> : null}
      {chat && !available ? (
        <div className="text-center">
          <OwnAppsLink />
        </div>
      ) : null}
    </li>
  );
}

function GoogleTerms() {
  const link = 'underline underline-offset-4';
  return (
    <p className="flex flex-wrap justify-center gap-x-2 text-center text-muted-foreground text-xs">
      <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className={link}>
        {m.channels_youtube_terms()}
      </a>
      <a
        href="https://policies.google.com/privacy"
        target="_blank"
        rel="noreferrer"
        className={link}
      >
        {m.channels_google_privacy()}
      </a>
    </p>
  );
}

function CloseIcon() {
  return (
    <Icon>
      <path d="M18 6 6 18M6 6l12 12" />
    </Icon>
  );
}

function BackIcon() {
  return (
    <Icon>
      <path d="m15 18-6-6 6-6" />
    </Icon>
  );
}

function PickedForm(
  props: AddChannelProps & { readonly picked: string; readonly fieldPrefix: string },
) {
  const { picked } = props;
  if (connectsByChat(props, picked)) {
    return (
      <ChatConnectForm
        workspaceId={props.workspaceId}
        provider={picked}
        onConnected={props.onClose}
      />
    );
  }
  return (
    <ConnectForm
      provider={picked}
      instance={props.available.some((option) => option.id === picked && option.instance)}
      pending={props.pending}
      connect={props.connect}
      error={props.errorFor(picked)}
      fieldPrefix={props.fieldPrefix}
    />
  );
}

export function AddChannelDialog(props: AddChannelProps) {
  const { available, pending, connect, onClose } = props;
  const [picked, setPicked] = useState<string | null>(props.initial);
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const fieldPrefix = useId();
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => opener?.focus();
  }, []);
  useEffect(() => {
    const target = picked === null ? 'li button:not([disabled])' : 'input';
    (panel.current?.querySelector<HTMLElement>(target) ?? panel.current)?.focus();
  }, [picked]);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      const root = panel.current;
      if (event.key !== 'Tab' || root === null || root.contains(document.activeElement)) return;
      event.preventDefault();
      root.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  const ids = available.map((option) => option.id);
  const providers = [...new Set([...knownProviders(), ...ids])];
  const pick = (provider: string) => {
    if (needsForm(available.find((option) => option.id === provider))) setPicked(provider);
    else connect({ provider });
  };
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-black/50 p-4 sm:pt-[12vh]">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        onKeyDown={trapTab}
        className="flex max-h-full w-full max-w-2xl flex-col gap-5 overflow-y-auto rounded-2xl border bg-background p-6 shadow-lg outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-semibold text-xl tracking-tight">
              {m.channels_connect_title()}
            </h2>
            <p id={bodyId} className="text-muted-foreground text-sm">
              {available.length === 0 ? m.channels_connect_none() : m.channels_connect_body()}
            </p>
          </div>
          <Button variant="ghost" size="icon" aria-label={m.dialog_close()} onClick={onClose}>
            <CloseIcon />
          </Button>
        </div>
        {picked === null ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {providers.map((provider) => (
              <Tile
                key={provider}
                provider={provider}
                available={ids.includes(provider)}
                chat={connectsByChat(props, provider)}
                pending={pending}
                onPick={pick}
              />
            ))}
          </ul>
        ) : (
          <div className="flex flex-col gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => setPicked(null)}
            >
              <BackIcon />
              {m.channels_all_networks()}
            </Button>
            <PickedForm {...props} picked={picked} fieldPrefix={fieldPrefix} />
          </div>
        )}
      </div>
    </div>
  );
}
