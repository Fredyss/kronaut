import type { Keyring } from '@kronaut/credentials';
import { CommandError } from './errors.ts';
import { namedOrOnly, serverApps } from './provider-app-choice.ts';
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
  const off = apps.find((app) => app.status === 'disabled' && app.client_id === wanted);
  refuseExisting(off, provider);
  const usable = apps.filter((app) => app.status !== 'disabled');
  const app = namedOrOnly(usable, provider, wanted);
  if (app === undefined) {
    throw new CommandError((m) =>
      wanted === undefined
        ? m.provider_app_missing({ provider })
        : m.provider_app_none({ provider }),
    );
  }
  const active = usable.find((other) => other.status === 'active');
  if (app.status !== 'active' && active !== undefined) {
    const clientId = active.client_id;
    throw new CommandError((m) => m.provider_app_second({ provider, clientId }));
  }
  return app;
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
    return app.id;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app secret replaced');
  return id;
}
