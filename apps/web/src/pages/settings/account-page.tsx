import { type ControlIds, Select, SettingsCard, SettingsPage, SettingsRow } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useLocale } from '../../base/locale/context.ts';
import { m } from '../../base/locale/i18n.ts';
import { LocaleSelect } from '../../base/locale/select.tsx';
import { useHeld } from '../../base/ui/use-stay.ts';
import { m as accountText } from '../../i18n/account.ts';
import { SecondFactorCard } from '../../lists/second-factor/second-factor-card.tsx';
import { ClosedWorkspaces } from '../../lists/workspace-data/closed-workspaces.tsx';
import { chooseTheme, THEMES, type Theme, useTheme } from '../../records/theme/theme.tsx';
import { DisplayNameForm } from './display-name-form.tsx';
import { PasswordCard } from './password-form.tsx';

function themeOption(theme: Theme): string {
  switch (theme) {
    case 'system':
      return accountText.account_theme_system();
    case 'light':
      return accountText.account_theme_light();
    case 'dark':
      return accountText.account_theme_dark();
  }
}

function ThemeSelect(ids: ControlIds) {
  const theme = useTheme();
  return (
    <Select
      {...ids}
      value={theme}
      onChange={(event) => {
        const next = THEMES.find((option) => option === event.currentTarget.value);
        if (next !== undefined) chooseTheme(next);
      }}
    >
      {THEMES.map((option) => (
        <option key={option} value={option}>
          {themeOption(option)}
        </option>
      ))}
    </Select>
  );
}

function Value({ value }: { readonly value: string | null }) {
  return value === null ? (
    <span className="text-muted-foreground">{accountText.account_not_set()}</span>
  ) : (
    <span className="truncate">{value}</span>
  );
}

export function AccountSettingsPage() {
  const client = useApiClient();
  const me = useQuery(meQuery(client)).data;
  const user = me?.user;
  const hold = useHeld();
  const { wanted } = useLocale();
  return (
    <SettingsPage title={accountText.account_page_title()}>
      {me === undefined ? null : <ClosedWorkspaces closed={me.closedWorkspaces} />}
      {user === undefined ? null : (
        <SettingsCard title={accountText.account_profile_title()}>
          <SettingsRow label={m.login_email()}>
            <Value value={user.email} />
          </SettingsRow>
          <SettingsRow label={accountText.account_display_name()}>
            {(ids) => (
              <DisplayNameForm key={user.id} {...ids} userId={user.id} stored={user.displayName} />
            )}
          </SettingsRow>
        </SettingsCard>
      )}
      <SettingsCard title={accountText.account_preferences_title()}>
        <SettingsRow label={m.locale_label()}>
          {(ids) => <LocaleSelect {...ids} saved={wanted} disabled={hold !== null} />}
        </SettingsRow>
        <SettingsRow label={accountText.account_theme()}>
          {(ids) => <ThemeSelect {...ids} />}
        </SettingsRow>
      </SettingsCard>
      {user === undefined ? null : <PasswordCard key={user.id} />}
      {me?.secondFactor === undefined ? null : (
        <SecondFactorCard userId={me.user.id} factor={me.secondFactor} />
      )}
    </SettingsPage>
  );
}
