import { m } from '../../../base/locale/i18n.ts';
import { networkBeside } from '../../../base/providers/ui.ts';

export function channelOnNetwork(name: string, provider: string): string {
  const network = networkBeside(name, provider);
  return network === null ? name : m.compose_limit_channel({ channel: name, network });
}
