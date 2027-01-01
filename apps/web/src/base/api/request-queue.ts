import { toApiRequestError } from '@kronaut/sdk';

// Shorter than what any request has for its answer. One that has been given up must not go out later.
const WAIT_MS = 10_000;

// What the server would say, if the session of the page had ended there.
export const REFUSED = toApiRequestError(null, 401);

type Waiting = PromiseWithResolvers<void>;

// The requests that wait for the answer to one question.
export function createQueue() {
  const waiting = new Map<Waiting, ReturnType<typeof setTimeout>>();
  const settle = (one: Waiting, how: (one: Waiting) => void) => {
    clearTimeout(waiting.get(one));
    waiting.delete(one);
    how(one);
  };
  const fail = (error: unknown) => {
    for (const one of [...waiting.keys()]) settle(one, ({ reject }) => reject(error));
  };
  return {
    wait: () => {
      const one = Promise.withResolvers<void>();
      const giveUp = () => settle(one, ({ reject }) => reject(toApiRequestError(null, 0)));
      waiting.set(one, setTimeout(giveUp, WAIT_MS));
      return one.promise;
    },
    go: () => {
      for (const one of [...waiting.keys()]) settle(one, ({ resolve }) => resolve());
    },
    fail,
    refuse: () => fail(REFUSED),
  };
}
