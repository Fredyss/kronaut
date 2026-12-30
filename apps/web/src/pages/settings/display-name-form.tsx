import { authMeUpdate } from '@kronaut/sdk';
import { Button, type ControlIds, Input, toast } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isUnauthenticated } from '../../base/api/errors.ts';
import { type Me, meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as accountText } from '../../i18n/account.ts';

const DISPLAY_NAME_MAX_LENGTH = 80;

interface DisplayNameFormProps extends ControlIds {
  readonly stored: string | null;
}

export function DisplayNameForm({ stored, ...ids }: DisplayNameFormProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [value, setValue] = useState(stored ?? '');
  const save = useMutation({
    mutationFn: async (displayName: string | null) =>
      (await authMeUpdate({ client, body: { displayName } })).data.user,
    onSuccess: (user) => {
      queryClient.setQueryData(meQuery(client).queryKey, (old: Me | undefined) =>
        old?.user.id === user.id
          ? { ...old, user: { ...old.user, displayName: user.displayName } }
          : old,
      );
      setValue(user.displayName ?? '');
      toast(accountText.account_name_saved());
    },
    onError: (error) => {
      if (!isUnauthenticated(error)) toast(accountText.account_name_failed(), 'destructive');
    },
  });
  const next = value.trim();
  const changed = next !== (stored ?? '');
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (changed && !save.isPending) save.mutate(next === '' ? null : next);
      }}
    >
      <Input
        {...ids}
        value={value}
        maxLength={DISPLAY_NAME_MAX_LENGTH}
        autoComplete="name"
        className="h-9 w-40 sm:w-56"
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      <Button type="submit" size="sm" disabled={!changed || save.isPending}>
        {m.settings_save()}
      </Button>
    </form>
  );
}
