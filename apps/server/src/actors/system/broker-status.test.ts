import { describe, expect, it } from 'vitest';
import { createBrokerClient } from '../../base/broker/client.ts';
import { overSocket } from '../../base/broker/socket-exchange.ts';
import type { Exchanged } from '../../base/broker/wire.ts';
import { brokerStatus } from './broker-status.ts';

const replying = (reply: Exchanged) => createBrokerClient(async () => reply);

describe('brokerStatus', () => {
  it('is unreachable when no broker listens', async () => {
    const broker = createBrokerClient(overSocket('/nonexistent/broker.sock'));
    expect(await brokerStatus(broker)).toBe('unreachable');
  });

  it('is not answering when a call ends without an answer', async () => {
    expect(await brokerStatus(replying({ kind: 'unknown' }))).toBe('not_answering');
    const refused = '{"kind":"refused","reason":"unknown_action"}';
    expect(await brokerStatus(replying({ kind: 'line', line: refused }))).toBe('not_answering');
  });

  it('is ok when the broker answers', async () => {
    const line = '{"kind":"answer","answer":{"version":"1"}}';
    expect(await brokerStatus(replying({ kind: 'line', line }))).toBe('ok');
  });
});
