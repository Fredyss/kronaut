import { SettingsCard, SettingsPage, SettingsRow, Switch } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import {
  type EmailPreferences,
  emailPreferencesQuery,
  type PreferencesOf,
  useSaveEmailPreferences,
} from './email-preferences.ts';

const ROWS = [
  {
    key: 'failures',
    label: () => settingsText.settings_email_failures(),
    hint: () => settingsText.settings_email_failures_hint(),
  },
  {
    key: 'approvals',
    label: () => settingsText.settings_email_approvals(),
    hint: () => settingsText.settings_email_approvals_hint(),
  },
  {
    key: 'channels',
    label: () => settingsText.settings_email_channels(),
    hint: () => settingsText.settings_email_channels_hint(),
  },
] as const satisfies readonly {
  readonly key: keyof EmailPreferences;
  label(): string;
  hint(): string;
}[];

function EmailPreferencesCard({ whose }: { readonly whose: PreferencesOf }) {
  const client = useApiClient();
  const preferences = useQuery(emailPreferencesQuery(client, whose));
  const save = useSaveEmailPreferences(whose);
  const email = preferences.data;
  if (email === undefined) {
    return preferences.isError ? (
      <p role="alert" className="text-destructive text-sm">
        {m.error_generic()}
      </p>
    ) : (
      <p className="text-muted-foreground text-sm">{m.loading()}</p>
    );
  }
  return (
    <SettingsCard title={settingsText.settings_email_title()}>
      {ROWS.map((row) => (
        <SettingsRow key={row.key} label={row.label()} description={row.hint()}>
          {(ids) => (
            <Switch
              {...ids}
              checked={email[row.key]}
              onCheckedChange={(on) => save.mutate({ key: row.key, on })}
            />
          )}
        </SettingsRow>
      ))}
    </SettingsCard>
  );
}

export function NotificationSettingsPage() {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const workspace = me?.workspaces[0];
  return (
    <SettingsPage title={m.notifications_title()}>
      {me === undefined || workspace === undefined ? null : (
        <EmailPreferencesCard whose={{ workspaceId: workspace.id, userId: me.user.id }} />
      )}
      <p className="text-muted-foreground text-sm">{settingsText.settings_in_app_note()}</p>
    </SettingsPage>
  );
}
