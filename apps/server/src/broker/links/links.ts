import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { type LinkMakerDeps, makeLinks } from '../../broker-steps/shorten/make-links.ts';
import { readClicks } from '../../records/short-links/clicks.ts';

const JOB_BUDGET_MS = 30_000;

export async function ensureLinks(
  deps: LinkMakerDeps & { readonly budgetMs?: number | undefined },
  { workspaceId, destinationId }: BrokerInput<'links.ensure'>,
): Promise<BrokerAnswer<'links.ensure'>> {
  const { budgetMs = JOB_BUDGET_MS } = deps;
  return { left: await makeLinks(deps, { workspaceId, id: destinationId }, budgetMs) };
}

export function countClicks(
  deps: Parameters<typeof readClicks>[0],
  { workspaceId }: BrokerInput<'links.clicks'>,
): Promise<BrokerAnswer<'links.clicks'>> {
  return readClicks(deps, workspaceId);
}
