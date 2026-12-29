import { Button, trapTab } from '@kronaut/ui';
import { useEffect, useId, useRef, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as channelsText } from '../../i18n/channels.ts';
import { ChatConnectForm } from './chat-connect.tsx';
import { ConnectForm, type ConnectRequest } from './connect-option.tsx';
import type { NetworkSetup } from './network-setup.ts';
import { NetworkTiles } from './network-tiles.tsx';
import { type Connectable, type Connectables, connectsByChat } from './queries.ts';

export interface AddChannelProps {
  readonly workspaceId: string;
  readonly available: readonly Connectable[];
  readonly connectPaths: Connectables['connectPaths'];
  readonly setup: NetworkSetup;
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
    const target = picked === null ? 'li button:not([disabled]), li a[href^="/"]' : 'input';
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
        className="flex max-h-full w-full max-w-2xl flex-col gap-5 overflow-y-auto rounded-2xl border bg-card p-6 shadow-lg outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="font-semibold text-xl tracking-tight">
              {channelsText.channels_connect_title()}
            </h2>
            <p id={bodyId} className="text-muted-foreground text-sm">
              {available.length === 0
                ? channelsText.channels_connect_none()
                : channelsText.channels_connect_body()}
            </p>
          </div>
          <Button variant="ghost" size="icon" aria-label={m.dialog_close()} onClick={onClose}>
            <CloseIcon />
          </Button>
        </div>
        {picked === null ? (
          <NetworkTiles
            available={available}
            connectPaths={props.connectPaths}
            setup={props.setup}
            pending={pending}
            onPick={pick}
          />
        ) : (
          <div className="flex flex-col gap-4">
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              onClick={() => setPicked(null)}
            >
              <BackIcon />
              {channelsText.channels_all_networks()}
            </Button>
            <PickedForm {...props} picked={picked} fieldPrefix={fieldPrefix} />
          </div>
        )}
      </div>
    </div>
  );
}
