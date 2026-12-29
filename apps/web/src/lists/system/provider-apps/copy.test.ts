import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../../../../../..');

const ENGLISH = {
  system_provider_apps_title: 'Networks on this server',
  system_provider_apps_empty: 'No network on this server needs an app.',
  system_provider_app_active: 'Set up',
  system_provider_app_misconfigured: 'Needs fixing',
  system_provider_app_disabled: 'Turned off',
  system_provider_app_none: 'Not set up',
  system_provider_app_workspace_apps: 'Workspaces can register their own app.',
  system_provider_app_own_apps: 'Open Own apps',
};

const GUIDE_ENGLISH = {
  system_guide_steps_title: 'Set up the app',
  system_guide_instagram_step_1:
    'In Meta for Developers, create an app of the Business type and add the Instagram use case with "API setup with Instagram login".',
  system_guide_instagram_step_2: 'Give the use case the permissions listed below.',
  system_guide_instagram_step_3:
    'In the business login settings, add the callback URL below as a redirect URI. It must match exactly.',
  system_guide_instagram_step_4:
    'In the same settings, set the deauthorize callback URL to {deauthorizeUrl} and the data deletion request URL to {deletionUrl}.',
  system_guide_instagram_step_5:
    'Add a public Instagram professional account as an Instagram Tester.',
  system_guide_instagram_step_6:
    'Copy the Instagram app ID and Instagram app secret, not the Meta ones, and run the command below on the server.',
  system_guide_x_com_step_1:
    'In the X developer console, create an app and set up OAuth 2.0 user authentication with the type "Web App, Automated App or Bot".',
  system_guide_x_com_step_2:
    'Add the callback URL below and give the app read and write permissions.',
  system_guide_x_com_step_3:
    'Copy the OAuth 2.0 Client ID and Client Secret, not the API key and secret, and run the command below on the server.',
  system_guide_callback: 'Callback URL',
  system_guide_scopes: 'Permissions Kronaut asks for',
  system_guide_caveats: 'Before you start',
  system_guide_caveat_checked: 'Checked {date}',
  system_guide_caveat_app_review:
    'Only accounts you own or manage can connect until the network approves the app in its App Review.',
  system_guide_caveat_business_verification:
    'To take the app live, the network asks for a business that has passed its Business Verification.',
  system_guide_caveat_paid_usage:
    "The network bills the app's developer account for API use. Add credit there before you publish.",
  system_guide_caveat_test_mode_token_expiry:
    'While the app is in test mode, the network ends sign-ins after a few days and every channel has to reconnect.',
  system_guide_caveat_legal_entity:
    'The network gives API access only to a registered company or other legal entity.',
  system_guide_caveat_login_availability:
    "The network may not offer its login product to a newly created app. Check that your app's setup still offers it before you go on.",
  system_guide_command: 'Register the app on the server',
  system_guide_command_hint:
    'Run it in the folder with compose.yaml, with the secret in the environment variable the command names. The command never contains the secret.',
  system_guide_copy_callback: 'Copy callback URL',
  system_guide_copy_command: 'Copy command',
  system_guide_copied: 'Copied.',
  system_guide_copy_failed: "Couldn't copy.",
};

const PARAMETERS: Readonly<Record<string, readonly [string, number]>> = {
  system_guide_instagram_step_4: ['{deauthorizeUrl}', 1],
  system_guide_facebook_step_4: ['{deletionUrl}', 1],
  system_guide_facebook_step_5: ['{deauthorizeUrl}', 1],
  system_guide_threads_step_4: ['{deletionUrl}', 1],
  system_guide_caveat_checked: ['{date}', 1],
};

function catalog(locale: string): Record<string, unknown> {
  const file = resolve(ROOT, `packages/i18n/messages/system/${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

describe('network apps copy', () => {
  it('has the PRD English strings', () => {
    expect(catalog('en')).toMatchObject(ENGLISH);
  });

  for (const locale of ['sk', 'cs']) {
    it(`has every key translated in ${locale}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(ENGLISH)) {
        expect(typeof messages[key], key).toBe('string');
        expect((messages[key] as string).trim(), key).not.toBe('');
      }
    });
  }

  it('says in the self-hosting guide that Settings → Networks shows the network apps', () => {
    const guide = readFileSync(resolve(ROOT, 'docs/guides/self-hosting.md'), 'utf8');
    expect(guide).toContain(
      "Settings → System then shows the publishing SLOs, background jobs, provider incidents, and API version sunsets, and Settings → Networks shows each network's state and setup guide.",
    );
  });
});

describe('setup guide copy', () => {
  it('has the PRD English strings', () => {
    expect(catalog('en')).toMatchObject(GUIDE_ENGLISH);
  });

  for (const locale of ['en', 'sk', 'cs']) {
    it(`has every guide key in ${locale}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(GUIDE_ENGLISH)) {
        expect(typeof messages[key], key).toBe('string');
        expect((messages[key] as string).trim(), key).not.toBe('');
      }
    });

    it(`keeps the callback URL and {date} parameters in ${locale}`, () => {
      const messages = catalog(locale);
      for (const [key, [parameter, count]] of Object.entries(PARAMETERS)) {
        expect(String(messages[key]).split(parameter).length - 1, key).toBe(count);
      }
    });
  }
});
