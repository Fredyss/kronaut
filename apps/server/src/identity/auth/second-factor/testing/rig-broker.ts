import type { BrokerClient } from '../../../../base/broker/client.ts';

type Asked = 'totp.check' | 'totp.start';

interface Held {
  asked(): number;
  release(): void;
}

export interface RigBroker {
  readonly client: BrokerClient;
  // While it runs, the broker answers nothing.
  whileDown<T>(run: () => Promise<T>): Promise<T>;
  // Calls of this action get no answer until `release`.
  hold(action: Asked): Held;
  release(): void;
  // `change` happens once, after the next answer to this action and before the account is locked.
  onceAnswered(action: Asked, change: () => unknown): void;
}

export function rigBroker(real: BrokerClient): RigBroker {
  let down = false;
  let held: {
    readonly action: string;
    readonly until: Promise<void>;
    asked: number;
    readonly release: () => void;
  } | null = null;
  const free = () => {
    held?.release();
    held = null;
  };
  let next: { readonly action: string; readonly change: () => unknown } | null = null;
  return {
    client: {
      call: async (name, input, gone) => {
        if (down) return { kind: 'not_started' };
        if (held?.action === name) {
          held.asked += 1;
          await held.until;
        }
        const outcome = await real.call(name, input, gone);
        if (next?.action === name) {
          const { change } = next;
          next = null;
          await change();
        }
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
    hold: (action) => {
      let release = () => {};
      const until = new Promise<void>((resolve) => {
        release = resolve;
      });
      const holding = { action, until, asked: 0, release };
      held = holding;
      return { asked: () => holding.asked, release: free };
    },
    release: free,
    onceAnswered: (action, change) => {
      next = { action, change };
    },
  };
}
