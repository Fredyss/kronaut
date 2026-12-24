import { describe, expect, it } from 'vitest';
import { PROVIDER_EGRESS } from '../providers/providers.ts';
import { BROKER_ACTIONS, type BrokerActionName } from './actions.ts';

const ASKS_A_NETWORK: readonly BrokerActionName[] = [
  'app.check_bot_token',
  'channel.capabilities',
  'channel.connect_chat',
  'channel.connect_finish',
  'channel.connect_start',
  'channel.live_options',
  'channel.revoke',
];

describe('the deadline of an action that asks a network', () => {
  it.each(ASKS_A_NETWORK)('outlasts the call, so %s can say that the network is silent', (name) => {
    expect(BROKER_ACTIONS[name].deadlineMs).toBeGreaterThan(PROVIDER_EGRESS.timeoutMs + 10_000);
  });
});
