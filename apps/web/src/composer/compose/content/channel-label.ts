import { m } from '../../../base/locale/i18n.ts';
import { networkBeside } from '../../../base/providers/ui.ts';

export function channelOnNetwork(
  label: string,
  provider: string,
  names: readonly string[],
): string {
  const network = names.map((name) => networkBeside(name, provider)).find((name) => name !== null);
  return network == null ? label : m.compose_limit_channel({ channel: label, network });
}
