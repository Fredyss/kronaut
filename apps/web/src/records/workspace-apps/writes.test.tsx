// @vitest-environment happy-dom
import { cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { keysAcrossLostAnswer, refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useDisableApp, useRegisterApp, useReplaceSecret, useSaveBotToken } from './writes.ts';

afterEach(cleanup);

it('resends an app registration under the same key after a lost answer', async () => {
  const draft = { clientId: 'id', clientSecret: 'secret' };
  const keys = await keysAcrossLostAnswer(() => useRegisterApp('ws_1', 'x_com'), draft);
  expect(keys).toHaveLength(2);
  expect(keys[1]).toBe(keys[0]);
});

writeContract(() => useRegisterApp('ws_1', 'x_com').mutateAsync, {
  kind: 'create',
  input: { clientId: 'id', clientSecret: 'secret' },
});
writeContract(() => useReplaceSecret('ws_1', 'x_com', () => undefined).mutateAsync, {
  kind: 'replace',
  input: 'secret',
});
writeContract(() => useSaveBotToken('ws_1', 'telegram', () => undefined).mutateAsync, {
  kind: 'replace',
  input: 'token',
});
writeContract(() => useDisableApp('ws_1', 'x_com').mutateAsync, {
  kind: 'delete',
  input: undefined,
});

const CONNECTABLE = ['channels', 'ws_1', 'providers'];
const done = () => undefined;
const draft = { clientId: 'id', clientSecret: 'secret' };
refreshContract(() => useRegisterApp('ws_1', 'x_com').mutateAsync, draft, CONNECTABLE);
refreshContract(() => useReplaceSecret('ws_1', 'x_com', done).mutateAsync, 'secret', CONNECTABLE);
refreshContract(() => useSaveBotToken('ws_1', 'telegram', done).mutateAsync, 'token', CONNECTABLE);
refreshContract(() => useDisableApp('ws_1', 'x_com').mutateAsync, undefined, CONNECTABLE);
