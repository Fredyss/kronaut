import * as en from '@kronaut/i18n/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import * as workspaceEn from '@kronaut/i18n/workspace/messages/en';
import { expect, type Page, test } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { stepAt, totpCode } from '../src/identity/auth/second-factor/totp.ts';
import { appUrl, fromEnv, KEYED_PERSON } from './env.ts';
import type { KeyedSecrets, VirtualPasskey } from './keyed-person.ts';

const NEXT_PASSWORD = 'a brand new passphrase';

test.use({ storageState: { cookies: [], origins: [] } });

async function holdPasskey(page: Page, passkey: VirtualPasskey) {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('WebAuthn.enable');
  const { authenticatorId } = await devtools.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      ...{ protocol: 'ctap2', transport: 'internal' },
      ...{ hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
    },
  });
  await devtools.send('WebAuthn.addCredential', {
    authenticatorId,
    credential: { ...passkey, isResidentCredential: true, signCount: 1 },
  });
  return (isUserVerified: boolean) =>
    devtools.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified });
}

async function signIn(page: Page, { password, totpSeed }: KeyedSecrets): Promise<void> {
  await page.goto(appUrl('/login'));
  await page.getByLabel(en.login_email({}), { exact: true }).fill(KEYED_PERSON.email);
  await page.getByLabel(en.login_password({}), { exact: true }).fill(password);
  await page.getByRole('button', { name: en.login_submit({}) }).click();
  const seed = Buffer.from(totpSeed, 'base64');
  const code = page.getByLabel(en.login_code_label({}), { exact: true });
  await code.fill(totpCode(seed, stepAt(Temporal.Now.instant())));
  await code.press('Enter');
  await expect(page.getByRole('button', { name: KEYED_PERSON.name })).toBeVisible();
}

// No worker runs here to make a real one; downloading it always asks for a confirmation first.
async function showFinishedExport(page: Page): Promise<void> {
  const now = Temporal.Now.instant();
  const at = (hours: number) => now.add({ hours }).toString({ smallestUnit: 'millisecond' });
  const item = {
    ...{ id: 'wexp_ready', state: 'ready', error: null, bytes: 48_300_000 },
    ...{ requestedBy: KEYED_PERSON.name, createdAt: at(-1), finishedAt: at(-1), expiresAt: at(71) },
  };
  await page.route('**/v1/workspaces/*/exports', (route) =>
    route.fulfill({ json: { items: [item] } }),
  );
}

test('confirms with a passkey, and sets a new password without the old one (AUTH-07)', async ({
  page,
}) => {
  const secrets = JSON.parse(fromEnv('E2E_KEYED_SECRETS')) as KeyedSecrets;
  const verifies = await holdPasskey(page, secrets.passkey);
  await signIn(page, secrets);

  await showFinishedExport(page);
  await page.goto(appUrl('/settings/workspace-data'));
  await page.getByRole('button', { name: workspaceEn.workspace_data_download({}) }).click();
  const dialog = page.getByRole('dialog');
  const confirm = dialog.getByRole('button', { name: en.reauth_passkey_confirm({}) });
  await expect(confirm).toBeFocused();
  await verifies(false);
  await confirm.click();
  await expect(dialog.getByRole('alert')).toHaveText(en.reauth_passkey_failed({}));
  await dialog.getByRole('button', { name: en.reauth_use_password({}) }).click();
  await expect(dialog.getByLabel(en.login_password({}), { exact: true })).toBeFocused();
  await dialog.getByRole('button', { name: en.reauth_use_passkey({}) }).click();
  await verifies(true);
  await confirm.click();
  await expect(dialog).toHaveCount(0);

  await page.goto(appUrl('/settings/account'));
  const card = page.getByRole('region', { name: en.login_password({}) });
  await card.getByRole('button', { name: settingsEn.settings_password_change({}) }).click();
  await expect(card.getByLabel(settingsEn.settings_password_current({}))).toHaveCount(0);
  await card.getByLabel(en.reset_password({}), { exact: true }).fill(NEXT_PASSWORD);
  await card.getByLabel(settingsEn.settings_password_repeat({})).fill(NEXT_PASSWORD);
  await card.getByRole('button', { name: settingsEn.settings_password_save_passkey({}) }).click();
  await expect(page.getByText(settingsEn.settings_password_changed({}))).toBeVisible();
  await expect(page.getByRole('button', { name: KEYED_PERSON.name })).toBeVisible();
});
