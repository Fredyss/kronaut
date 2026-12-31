import { authMeUpdate } from '@kronaut/sdk';
import { Button, type ControlIds, Input, toast } from '@kronaut/ui';
import { notifyManager, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { askAccountAgain, isSignedIn, keepInAccount } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as accountText } from '../../i18n/account.ts';

const DISPLAY_NAME_MAX_LENGTH = 80;

interface Save {
  readonly typed: string;
  readonly displayName: string | null;
  readonly userId: string;
}

interface DisplayNameFormProps extends ControlIds {
  readonly userId: string;
  readonly stored: string | null;
}

export function DisplayNameForm({ userId, stored, ...ids }: DisplayNameFormProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  // Only what was typed, so that a name saved or changed elsewhere shows as soon as it is known.
  const [typed, setTyped] = useState<string | null>(null);
  const value = typed ?? stored ?? '';
  const save = useMutation({
    mutationFn: async ({ displayName }: Save) =>
      (await authMeUpdate({ client, body: { displayName } })).data.user,
    onSuccess: ({ id, displayName }, sent) => {
      // Another tab can have signed in as somebody else, and then it is their name.
      if (![id, sent.userId].some((user) => isSignedIn(queryClient, user))) return;
      keepInAccount(queryClient, id, { displayName });
      // After the page has heard of the new name, or the old one would show in between. What was typed meanwhile stays.
      notifyManager.schedule(() => setTyped((now) => (now === sent.typed ? null : now)));
      toast(accountText.account_name_saved());
    },
    onError: (error, failed) => {
      if (isUnauthenticated(error) || !isSignedIn(queryClient, failed.userId)) return;
      toast(accountText.account_name_failed(), 'destructive');
    },
    onSettled: () => askAccountAgain(queryClient),
  });
  const next = value.trim();
  const changed = next !== (stored ?? '');
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (changed && !save.isPending)
          save.mutate({ typed: value, displayName: next === '' ? null : next, userId });
      }}
    >
      <Input
        {...ids}
        value={value}
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        autoComplete="name"
        className="h-9 w-40 sm:w-56"
        onChange={(event) => setTyped(event.currentTarget.value)}
      />
      <Button type="submit" size="sm" disabled={!changed || save.isPending}>
        {m.settings_save()}
      </Button>
    </form>
  );
}
