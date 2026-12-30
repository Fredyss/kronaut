import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { readClicks } from '../../records/short-links/clicks.ts';
import { type LinkMakerDeps, makeLinks } from '../../steps/publish/shorten/ensure.ts';

export async function ensureLinks(
  deps: LinkMakerDeps,
  { workspaceId, destinationId }: BrokerInput<'links.ensure'>,
): Promise<BrokerAnswer<'links.ensure'>> {
  return { left: await makeLinks(deps, { workspaceId, id: destinationId }) };
}

export function countClicks(
  deps: Parameters<typeof readClicks>[0],
  { workspaceId }: BrokerInput<'links.clicks'>,
): Promise<BrokerAnswer<'links.clicks'>> {
  return readClicks(deps, workspaceId);
}
