import { channelsConnectChat } from '@kronaut/sdk';
import { Button, Input, Label, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useId, useRef } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes, errorCode, errorStatus } from '../../base/api/errors.ts';
import { idempotency, type Keyed, keyFor } from '../../base/api/idempotency.ts';
import { apiErrorMessage, m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { OwnAppsLink } from './own-apps-link.tsx';
import { channelsKey } from './queries.ts';

const CHAT_MAX = 128;

const CHAT_ERRORS: Readonly<Record<string, () => string>> = {
  chat_not_found: () => m.channels_chat_not_found(),
  not_a_channel: () => m.channels_chat_not_a_channel(),
  bot_not_admin: () => m.channels_chat_bot_not_admin(),
};

interface ChatError {
  readonly text: string;
  readonly noBot: boolean;
}

function chatError(error: unknown): ChatError {
  const codes = detailCodes(error);
  if (codes.includes('app_config')) return { text: m.channels_chat_no_bot(), noBot: true };
  const known = codes.find((code) => Object.hasOwn(CHAT_ERRORS, code));
  const message = known === undefined ? undefined : CHAT_ERRORS[known];
  if (message !== undefined) return { text: message(), noBot: false };
  if (errorStatus(error) === 503) return { text: m.channels_connect_unavailable(), noBot: false };
  return { text: apiErrorMessage(errorCode(error)), noBot: false };
}

export interface ChatConnectProps {
  readonly workspaceId: string;
  readonly provider: string;
  onConnected(): void;
}

function useConnectChat({ workspaceId, provider, onConnected }: ChatConnectProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const keyed = useRef<Keyed | null>(null);
  return useMutation({
    mutationFn: async (chat: string) => {
      keyed.current = keyFor(keyed.current, chat);
      const headers = idempotency(keyed.current);
      const path = { workspaceId, provider };
      return (await channelsConnectChat({ client, path, body: { chat }, headers })).data;
    },
    onSuccess: async () => {
      toast(m.channels_connected());
      onConnected();
      await queryClient.invalidateQueries({ queryKey: channelsKey(workspaceId) });
    },
    onError: (error) => {
      if (errorStatus(error) !== null) keyed.current = null;
    },
  });
}

export function ChatConnectForm(props: ChatConnectProps) {
  const id = useId();
  const connect = useConnectChat(props);
  const failure = connect.error === null ? null : chatError(connect.error);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const chat = String(new FormData(event.currentTarget).get('chat') ?? '').trim();
    if (chat !== '' && !connect.isPending) connect.mutate(chat);
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{m.channels_chat_label()}</Label>
        <Input
          id={id}
          name="chat"
          required
          maxLength={CHAT_MAX}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={m.channels_chat_placeholder()}
          aria-invalid={failure !== null}
          aria-describedby={`${id}-hint${failure === null ? '' : ` ${id}-error`}`}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-sm">
          {m.channels_chat_hint()}
        </p>
        {failure === null ? null : (
          <p id={`${id}-error`} role="alert" className="text-destructive text-sm">
            {failure.text}
          </p>
        )}
        {failure?.noBot === true ? <OwnAppsLink /> : null}
      </div>
      <Button type="submit" variant="outline" className="self-end" disabled={connect.isPending}>
        {m.channels_connect_button({ name: providerUi(props.provider).name() })}
      </Button>
    </form>
  );
}
