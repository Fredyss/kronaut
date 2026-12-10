import { type UseQueryResult, useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../api/client.ts';
import {
  type ConsentChoices,
  consentFrom,
  type LiveOptions,
  NO_CHOICES,
  type TiktokConsent,
} from './consent.ts';
import { liveOptionsQuery } from './live-options.ts';

export interface ConsentChannel {
  readonly id: string;
  readonly label: string;
}

export interface ConsentEntry {
  readonly channel: ConsentChannel;
  readonly live: UseQueryResult<LiveOptions>;
  readonly choices: ConsentChoices;
  readonly consent: TiktokConsent | null;
  set(choices: ConsentChoices): void;
}

export interface Consents {
  readonly entries: readonly ConsentEntry[];
  readonly given: ReadonlyMap<string, TiktokConsent> | null;
}

export function useConsents(workspaceId: string, channels: readonly ConsentChannel[]): Consents {
  const client = useApiClient();
  const lives = useQueries({
    queries: channels.map(({ id }) => liveOptionsQuery(client, workspaceId, id)),
  });
  const [picked, setPicked] = useState<ReadonlyMap<string, ConsentChoices>>(new Map());
  const entries = channels.map((channel, index): ConsentEntry => {
    const live = lives[index] as UseQueryResult<LiveOptions>;
    const choices = picked.get(channel.id) ?? NO_CHOICES;
    return {
      channel,
      live,
      choices,
      consent: consentFrom(choices, live.data),
      set: (next) => setPicked((current) => new Map(current).set(channel.id, next)),
    };
  });
  const given = new Map<string, TiktokConsent>();
  for (const { channel, consent } of entries) if (consent !== null) given.set(channel.id, consent);
  return { entries, given: given.size === entries.length ? given : null };
}
