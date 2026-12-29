import type { Keyring } from '@kronaut/credentials';
import { sql } from 'kysely';
import { CommandError } from './errors.ts';
import {
  type AppSecrets,
  CLI,
  instanceApps,
  lockRegistration,
  type ProviderAppCommandDeps,
  restoreApp,
  sealSecrets,
} from './provider-app-store.ts';

export async function replaceAppSecret(
  deps: ProviderAppCommandDeps & { readonly keyring: Keyring },
  provider: string,
  secrets: AppSecrets,
): Promise<string> {
  const id = await deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const app = await instanceApps(trx, provider)
      .where('status', '<>', 'disabled')
      .orderBy(sql`status = 'active'`, 'desc')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(1)
      .executeTakeFirst();
    if (app === undefined) throw new CommandError((m) => m.provider_app_missing({ provider }));
    await restoreApp(trx, app.id, sealSecrets(deps.keyring, { id: app.id, provider }, secrets));
    return app.id;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app secret replaced');
  return id;
}
