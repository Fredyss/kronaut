import type { BrokerActionName, BrokerInput } from '../../../base/broker/actions.ts';
import type { Channel, Party, Person } from './party.ts';

export interface World {
  readonly me: Party;
  readonly other: Party;
  // A workspace with nothing of its own, whose neighbours have apps.
  readonly bare: Person;
}

interface Asks<N extends BrokerActionName> {
  readonly foreign: BrokerInput<N>;
  // The same call by whom the thing belongs to: without it, a thing that isn't due looks protected.
  readonly own: BrokerInput<N>;
}

export interface Case<N extends BrokerActionName> {
  readonly what: string;
  readonly asks: (world: World) => Asks<N> | Promise<Asks<N>>;
  readonly answer: object;
  readonly ownAnswer: object;
  readonly owner?: 'me';
  // The caller's own one-time state is gone after a wrong try.
  readonly spendsOwn?: true;
}

// Or why the action can't name a thing of somebody else.
export type Cases<Names extends BrokerActionName = BrokerActionName> = {
  readonly [N in Names]: readonly Case<N>[] | string;
};

export const NOT_FOUND = { kind: 'not_found' };

export function byBoth<Input>(asker: Person, owner: Person, input: (who: Person) => Input) {
  return { foreign: input(asker), own: input(owner) };
}

export const channelOf = ({ workspaceId }: Person, { accountId }: Channel) => ({
  workspaceId,
  accountId,
});
export const appOf = ({ workspaceId, who }: Person, provider: string) => ({
  workspaceId,
  provider,
  who,
});
