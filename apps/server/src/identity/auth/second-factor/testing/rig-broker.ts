import type { BrokerClient } from '../../../../base/broker/client.ts';

export interface RigBroker {
  readonly client: BrokerClient;
  // While it runs, the broker answers nothing.
  whileDown<T>(run: () => Promise<T>): Promise<T>;
  // `change` happens once, after the next code was checked and before the account is locked.
  onceChecked(change: () => Promise<unknown>): void;
}

export function rigBroker(real: BrokerClient): RigBroker {
  let down = false;
  let change: (() => Promise<unknown>) | null = null;
  return {
    client: {
      call: async (name, input, gone) => {
        if (down) return { kind: 'not_started' };
        const outcome = await real.call(name, input, gone);
        const run = name === 'totp.check' ? change : null;
        if (run !== null) change = null;
        await run?.();
        return outcome;
      },
    },
    whileDown: async (run) => {
      down = true;
      try {
        return await run();
      } finally {
        down = false;
      }
    },
    onceChecked: (next) => {
      change = next;
    },
  };
}
