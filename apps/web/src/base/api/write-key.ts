import { useState } from 'react';
import { idempotency, type Keyed, keyFor, stableJson } from './idempotency.ts';
import { writeOutcome } from './write-failure.ts';

export type WriteKind = 'create' | 'repeatable-create' | 'replace' | 'copy' | 'delete' | 'set';

// operation names the route when one key serves routes that share a path and body (add and
// remove, mark and unmark): it is fingerprinted, never sent.
export interface WriteRequest {
  readonly operation?: string;
  readonly path: object;
  readonly body?: unknown;
  readonly query?: object;
}

export type KeyedRequest<R extends WriteRequest> = Omit<R, 'operation'> & {
  readonly headers: ReturnType<typeof idempotency>;
};

export type KeyHeaders = KeyedRequest<WriteRequest>['headers'];

export interface WriteKey {
  send<R extends WriteRequest, T>(
    request: R,
    call: (keyed: KeyedRequest<R>) => Promise<T>,
  ): Promise<T>;
  failed(error: unknown): void;
  done(): void;
}

const RETRY_WINDOW_MS = 10 * 60 * 1000;

const REPLAYS: Readonly<Record<WriteKind, 'always' | 'for ten minutes' | 'never'>> = {
  create: 'always',
  delete: 'always',
  'repeatable-create': 'for ten minutes',
  replace: 'for ten minutes',
  copy: 'for ten minutes',
  set: 'never',
};

// A write whose answer was lost may have committed, so its key stays until done or the request
// changes: a resend refused before the replay (409 in progress, 429, 401) must not drop it. A key
// the server holds for a different request can never replay, so that refusal always drops it.
// A replace or a copy can be sent again on purpose with the same body, so its key serves retries
// only: ten minutes after the last attempt, the same request is a new one.
// A set says what shall be so, whatever was before, so sending it twice does no harm. A replay would: the old answer says
// that it is so, although somebody may have changed it back since, and the server changes nothing.
export function writeKey(kind: WriteKind): WriteKey {
  const replays = REPLAYS[kind];
  let keyed: Keyed | null = null;
  let uncertain = false;
  let last = 0;
  const forget = () => {
    keyed = null;
    uncertain = false;
  };
  const headers = (fingerprint: string) => {
    const over = replays === 'for ten minutes' && Date.now() - last >= RETRY_WINDOW_MS;
    if (over || replays === 'never') forget();
    last = Date.now();
    const next = keyFor(keyed, fingerprint);
    if (next !== keyed) uncertain = false;
    keyed = next;
    return idempotency(keyed);
  };
  return {
    send(request, call) {
      const {
        headers: _headers,
        operation,
        ...sent
      } = request as WriteRequest & {
        headers?: unknown;
      };
      const fingerprint = stableJson({ operation, ...sent });
      return call({ ...sent, headers: headers(fingerprint) } as KeyedRequest<typeof request>);
    },
    failed(error) {
      last = Date.now();
      const outcome = writeOutcome(error);
      if (outcome === 'forget') forget();
      else if (outcome === 'keep') uncertain = true;
      else if (!uncertain) keyed = null;
    },
    done: forget,
  };
}

export async function sendKeyed<R extends WriteRequest, T>(
  key: WriteKey,
  request: R,
  call: (keyed: KeyedRequest<R>) => Promise<T>,
): Promise<T> {
  try {
    const result = await key.send(request, call);
    key.done();
    return result;
  } catch (error) {
    key.failed(error);
    throw error;
  }
}

export function useWriteKey(kind: WriteKind): WriteKey {
  const [key] = useState(() => writeKey(kind));
  return key;
}

// One hook can write to many targets at once (a row per item); each target needs its own key,
// or overlapping writes would overwrite each other's state.
export function useWriteKeys(kind: WriteKind): (target: string) => WriteKey {
  const [keyFor] = useState(() => {
    const keys = new Map<string, WriteKey>();
    return (target: string) => {
      const known = keys.get(target);
      if (known !== undefined) return known;
      const key = writeKey(kind);
      keys.set(target, key);
      return key;
    };
  });
  return keyFor;
}
