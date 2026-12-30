import { startInstance } from './instance.ts';

export default async function globalSetup(): Promise<() => Promise<void>> {
  const instance = await startInstance();
  process.env.E2E_BASE_URL = instance.baseUrl;
  process.env.E2E_SETUP_LINK = instance.setupLink;
  process.env.E2E_NEWCOMER_LINK = instance.newcomerLink;
  process.env.E2E_PASSKEY_NEWCOMER_LINK = instance.passkeyNewcomerLink;
  process.env.E2E_CODED_PASSWORD = instance.coded.password;
  process.env.E2E_CODED_TOTP_SEED = instance.coded.totpSeed;
  process.env.E2E_KEYED_SECRETS = JSON.stringify(instance.keyed);
  return instance.stop;
}
