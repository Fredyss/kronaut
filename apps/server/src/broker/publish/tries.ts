import { setTimeout as sleep } from 'node:timers/promises';

const TRIES = 4;
const FIRST_WAIT_MS = 250;

// What the network said can't be asked for again, so writing it down is worth some patience.
export async function withTries<T>(write: () => Promise<T>): Promise<T> {
  for (let tried = 1; ; tried++) {
    try {
      return await write();
    } catch (err) {
      if (tried >= TRIES) throw err;
      await sleep(FIRST_WAIT_MS * 2 ** tried);
    }
  }
}
