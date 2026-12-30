import { join } from 'node:path';

export const OWNER = {
  email: 'owner@kronaut.test',
  name: 'Ada Owner',
  workspace: 'Smoke Studio',
} as const;

export const CODED_PERSON = {
  email: 'coded@kronaut.test',
  name: 'Cody Coded',
  workspace: 'Coded Studio',
} as const;

export const KEYED_PERSON = {
  email: 'keyed@kronaut.test',
  name: 'Kay Keyed',
  workspace: 'Keyed Studio',
} as const;

export const NEWCOMER = {
  email: 'newcomer@kronaut.test',
  name: 'Nela Newcomer',
  workspace: 'Newcomer Studio',
} as const;

export const PASSKEY_NEWCOMER = {
  email: 'passkey@kronaut.test',
  name: 'Pat Passkey',
  workspace: 'Passkey Studio',
} as const;

export const CHANNEL = {
  handle: 'smoke.bsky.social',
  displayName: 'Smoke Bluesky',
} as const;

export const TIME_ZONE = 'Europe/Bratislava';

export const AUTH_FILE = join(import.meta.dirname, '.auth', 'owner.json');

type EnvName =
  | 'E2E_BASE_URL'
  | 'E2E_SETUP_LINK'
  | 'E2E_NEWCOMER_LINK'
  | 'E2E_PASSKEY_NEWCOMER_LINK'
  | 'E2E_CODED_PASSWORD'
  | 'E2E_CODED_TOTP_SEED'
  | 'E2E_KEYED_SECRETS';

export function fromEnv(name: EnvName): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`${name} is not set; run the specs through playwright.config.ts`);
  }
  return value;
}

export function appUrl(path: string): string {
  return new URL(path, fromEnv('E2E_BASE_URL')).href;
}
