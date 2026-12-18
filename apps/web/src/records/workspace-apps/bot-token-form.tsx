import { Button, TextField } from '@kronaut/ui';
import { type FormEvent, useState } from 'react';
import { editing, Unconfirmed } from '../../base/ui/unconfirmed.tsx';
import { m as settingsText } from '../../i18n/settings.ts';
import { workspaceAppErrors } from './errors.ts';
import { useSaveBotToken } from './writes.ts';

const TOKEN_MAX = 160;

export interface BotTokenFormProps {
  readonly workspaceId: string;
  readonly provider: string;
  readonly name: string;
  readonly onClose?: () => void;
}

function BotSteps({ name }: { readonly name: string }) {
  return (
    <div className="flex flex-col gap-2 text-muted-foreground text-sm">
      <p>{settingsText.settings_workspace_apps_bot_intro({ provider: name })}</p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>{settingsText.settings_workspace_apps_bot_step_create({ provider: name })}</li>
        <li>{settingsText.settings_workspace_apps_bot_step_token()}</li>
        <li>{settingsText.settings_workspace_apps_bot_step_admin()}</li>
        <li>{settingsText.settings_workspace_apps_bot_step_channel()}</li>
      </ol>
    </div>
  );
}

export function BotTokenForm({ workspaceId, provider, name, onClose }: BotTokenFormProps) {
  const [token, setToken] = useState('');
  const save = useSaveBotToken(workspaceId, provider, () => {
    setToken('');
    onClose?.();
  });
  const lost = save.failure?.class === 'ambiguous';
  const errors = save.error === null || lost ? {} : workspaceAppErrors(save.error);
  const replacing = onClose !== undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (token.trim() !== '' && !save.isPending) save.mutate(token);
  };
  return (
    <form
      onSubmit={submit}
      className={replacing ? 'flex flex-col gap-3' : 'flex flex-col gap-4 px-6 py-4'}
    >
      {replacing ? null : <BotSteps name={name} />}
      <TextField
        label={
          replacing
            ? settingsText.settings_workspace_apps_new_token()
            : settingsText.settings_workspace_apps_bot_token()
        }
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={token}
        maxLength={TOKEN_MAX}
        disabled={save.isPending}
        error={errors.botToken ?? errors.form}
        onValueChange={editing(save, setToken)}
      />
      <Unconfirmed write={save} />
      <div className="flex flex-wrap justify-end gap-2">
        {replacing ? (
          <Button type="button" variant="ghost" disabled={save.isPending} onClick={onClose}>
            {settingsText.settings_workspace_apps_cancel()}
          </Button>
        ) : null}
        <Button type="submit" disabled={token.trim() === '' || save.isPending}>
          {settingsText.settings_workspace_apps_bot_save()}
        </Button>
      </div>
    </form>
  );
}
