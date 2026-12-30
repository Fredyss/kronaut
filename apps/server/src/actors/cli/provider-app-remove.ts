import { CommandError } from './errors.ts';
import { writeOperatorEvent } from './operator-events.ts';
import { namedOrOnly, serverApps } from './provider-app-choice.ts';
import {
  CLI,
  foreignKeyViolation,
  lockRegistration,
  type ProviderAppCommandDeps,
} from './provider-app-store.ts';

export async function removeApp(
  deps: ProviderAppCommandDeps,
  provider: string,
  wanted?: string,
): Promise<string> {
  const id = await deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const app = namedOrOnly(await serverApps(trx, provider), provider, wanted);
    if (app === undefined) throw new CommandError((m) => m.provider_app_none({ provider }));
    const { id: appId, client_id: clientId } = app;
    const removal = trx.deleteFrom('provider_apps').where('id', '=', appId).execute();
    await removal.catch((err: unknown) => {
      throw foreignKeyViolation(err)
        ? new CommandError((m) => m.provider_app_in_use({ provider, clientId }))
        : err;
    });
    await writeOperatorEvent(trx, 'cli.provider_app_removed', appId, {
      provider,
      client_id: clientId,
    });
    return appId;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app removed');
  return id;
}
