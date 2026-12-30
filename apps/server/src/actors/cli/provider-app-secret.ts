import type { Keyring } from '@kronaut/credentials';
import { CommandError } from './errors.ts';
import { writeOperatorEvent } from './operator-events.ts';
import { namedOrOnly, refuseBesideActive, serverApps } from './provider-app-choice.ts';
import {
  type AppSecrets,
  CLI,
  lockRegistration,
  type ProviderAppCommandDeps,
  refuseExisting,
  restoreApp,
  type ServerApp,
  sealSecrets,
} from './provider-app-store.ts';

function repairable(
  apps: readonly ServerApp[],
  provider: string,
  wanted: string | undefined,
): ServerApp {
  const given = apps.find((app) => app.client_id === wanted);
  refuseBesideActive(apps, given, provider);
  if (given?.status === 'disabled') refuseExisting(given, provider);
  const usable = apps.filter((app) => app.status !== 'disabled');
  const app = namedOrOnly(usable, provider, wanted);
  if (app !== undefined) return app;
  throw new CommandError((m) =>
    wanted === undefined ? m.provider_app_missing({ provider }) : m.provider_app_none({ provider }),
  );
}

export async function replaceAppSecret(
  deps: ProviderAppCommandDeps & { readonly keyring: Keyring },
  provider: string,
  secrets: AppSecrets,
  wanted?: string,
): Promise<string> {
  const id = await deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const app = repairable(await serverApps(trx, provider), provider, wanted);
    await restoreApp(trx, app.id, sealSecrets(deps.keyring, { id: app.id, provider }, secrets));
    await writeOperatorEvent(trx, 'cli.provider_app_secret_replaced', app.id, { provider });
    return app.id;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app secret replaced');
  return id;
}
