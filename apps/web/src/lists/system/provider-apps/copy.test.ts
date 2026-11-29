import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../../../../../..');

const ENGLISH = {
  system_provider_apps_title: 'Network apps',
  system_provider_apps_empty: 'No network on this server needs an app.',
  system_provider_app_active: 'Server app active',
  system_provider_app_misconfigured: 'Server app misconfigured',
  system_provider_app_disabled: 'Server app disabled',
  system_provider_app_none: 'No server app',
  system_provider_app_workspace_apps: 'Workspaces can register their own app.',
  system_provider_app_own_apps: 'Open Own apps',
};

function catalog(locale: string): Record<string, unknown> {
  const file = resolve(ROOT, `packages/i18n/messages/settings/${locale}.json`);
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

  it('says in the self-hosting guide that Settings → System shows the network apps', () => {
    const guide = readFileSync(resolve(ROOT, 'docs/guides/self-hosting.md'), 'utf8');
    expect(guide).toContain(
      'Settings → System then shows the publishing SLOs, background jobs, provider incidents, API version sunsets, and the network apps with their setup guides.',
    );
  });
});
