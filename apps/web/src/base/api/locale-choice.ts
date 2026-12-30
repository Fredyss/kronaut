import { authMeUpdate, type Client } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import {
  type Mutation,
  type QueryClient,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useState } from 'react';
import { type Locale, m } from '../locale/i18n.ts';
import { browserLanguages, pickLocale } from '../locale/pick-locale.ts';
import { isUnauthenticated } from './errors.ts';
import { withinLimit } from './lost-answer.ts';
import { type Me, meQuery } from './me.ts';

interface LocaleChoice {
  readonly wanted: Locale;
  choose(locale: Locale): void;
}

interface Save {
  readonly locale: Locale;
  readonly userId: string;
}

const SAVES = { mutationKey: ['locale'], status: 'pending' } as const;
const localeOf = (save: Mutation<unknown, Error, unknown>) => (save.state.variables as Save).locale;

// The language of the account, or the last one picked while it is being saved.
export function accountLocale(queryClient: QueryClient, me: Me): Locale {
  const saves = queryClient.getMutationCache().findAll(SAVES).map(localeOf);
  return pickLocale(saves.at(-1) ?? me.user.locale, browserLanguages());
}

export function useLocaleChoice(client: Client): LocaleChoice {
  const queryClient = useQueryClient();
  const { queryKey } = meQuery(client);
  const me = useQuery({ ...meQuery(client), enabled: false }).data;
  const saving = useMutationState({ filters: SAVES, select: localeOf }).at(-1);
  const [chosen, setChosen] = useState<Locale | null>(null);
  const save = useMutation({
    mutationKey: SAVES.mutationKey,
    // One after another, so that an earlier pick doesn't undo a later one, unless it is saved after the limit.
    scope: { id: 'locale' },
    mutationFn: ({ locale }: Save) => withinLimit(authMeUpdate({ client, body: { locale } })),
    onSuccess: (_answer, { locale, userId }) => {
      queryClient.setQueryData(queryKey, (old: Me | undefined) =>
        old?.user.id === userId ? { ...old, user: { ...old.user, locale } } : old,
      );
    },
    onError: (error) => {
      if (!isUnauthenticated(error)) toast(m.locale_save_failed(), 'destructive');
    },
    onSettled: (_answer, _error, { userId }) => {
      if (queryClient.getQueryData(queryKey)?.user.id !== userId) return;
      // A question that was asked before can still bring the old one. Whoever waits for it gets the answer to this one.
      const account = queryClient.getQueryCache().find({ queryKey });
      account?.fetch(undefined, { cancelRefetch: true }).catch(() => undefined);
    },
  });
  return {
    wanted: chosen ?? saving ?? pickLocale(me?.user.locale, browserLanguages()),
    choose: (locale) => {
      setChosen(me === undefined ? locale : null);
      if (me !== undefined) save.mutate({ locale, userId: me.user.id });
    },
  };
}
