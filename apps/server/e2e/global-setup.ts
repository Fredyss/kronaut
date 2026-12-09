import { startInstance } from './instance.ts';

export default async function globalSetup(): Promise<() => Promise<void>> {
  const instance = await startInstance();
  process.env.E2E_BASE_URL = instance.baseUrl;
  process.env.E2E_SETUP_LINK = instance.setupLink;
  return instance.stop;
}
