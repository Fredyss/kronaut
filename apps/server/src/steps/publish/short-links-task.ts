import type { Task } from 'graphile-worker';
import * as z from 'zod';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';

const PayloadSchema = z.object({ workspaceId: z.uuid(), id: z.uuid() });

export function shortLinksTask({ broker }: { readonly broker: BrokerClient }): Task {
  return async (payload) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) return;
    const { workspaceId, id: destinationId } = parsed.data;
    const { left } = await askBroker(broker, 'links.ensure', { workspaceId, destinationId });
    if (left > 0) throw new Error(`${left} short links are waiting for a retry`);
  };
}
