import { CommandError } from './errors.ts';
import {
  CLI,
  foreignKeyViolation,
  lockRegistration,
  type ProviderAppCommandDeps,
  preferredApp,
} from './provider-app-store.ts';

export async function removeApp(
  deps: ProviderAppCommandDeps,
  provider: string,
  wanted?: string,
): Promise<string> {
  const id = await deps.db.withActor(CLI, async (trx) => {
    await lockRegistration(trx, provider);
    const named = preferredApp(trx, provider).select('client_id');
    const app = await (wanted === undefined
      ? named
      : named.where('client_id', '=', wanted)
    ).executeTakeFirst();
    if (app === undefined) throw new CommandError((m) => m.provider_app_none({ provider }));
    const { id: appId, client_id: clientId } = app;
    const removal = trx.deleteFrom('provider_apps').where('id', '=', appId).execute();
    await removal.catch((err: unknown) => {
      throw foreignKeyViolation(err)
        ? new CommandError((m) => m.provider_app_in_use({ provider, clientId }))
        : err;
    });
    return appId;
  });
  deps.logger.info({ providerAppId: id, provider }, 'provider app removed');
  return id;
}
