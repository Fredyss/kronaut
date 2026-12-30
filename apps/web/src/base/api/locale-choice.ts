import { authMeUpdate, type Client } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { type Locale, m } from '../locale/i18n.ts';
import { browserLanguages, pickLocale } from '../locale/pick-locale.ts';
import { isUnauthenticated } from './errors.ts';
import { type Me, meQuery } from './me.ts';

interface LocaleChoice {
  readonly wanted: Locale;
  choose(locale: Locale): void;
}

interface Change {
  readonly locale: Locale;
  readonly previous: string;
}

// `onPick` hears the language that the person picks here, and the earlier one when that can't be saved.
export function useLocaleChoice(client: Client, onPick: (locale: Locale) => void): LocaleChoice {
  const queryClient = useQueryClient();
  const { queryKey } = meQuery(client);
  const me = useQuery({ ...meQuery(client), enabled: false }).data;
  const [chosen, setChosen] = useState<Locale | null>(null);
  const setUserLocale = (locale: string) =>
    queryClient.setQueryData(queryKey, (old: Me | undefined) =>
      old === undefined ? old : { ...old, user: { ...old.user, locale } },
    );
  const save = useMutation({
    mutationFn: ({ locale }: Change) => authMeUpdate({ client, body: { locale } }),
    onError: (error, { locale, previous }) => {
      if (queryClient.getQueryData(queryKey)?.user.locale === locale) {
        setUserLocale(previous);
        onPick(pickLocale(previous, browserLanguages()));
      }
      if (!isUnauthenticated(error)) toast(m.locale_save_failed(), 'destructive');
    },
  });
  return {
    wanted: chosen ?? pickLocale(me?.user.locale, browserLanguages()),
    choose: (locale) => {
      onPick(locale);
      if (me === undefined) {
        setChosen(locale);
        return;
      }
      void queryClient.cancelQueries({ queryKey });
      setUserLocale(locale);
      setChosen(null);
      save.mutate({ locale, previous: me.user.locale });
    },
  };
}
