import { useState } from 'react';
import { errorCode, isAmbiguous } from './errors.ts';
import { idempotency, type Keyed, keyFor } from './idempotency.ts';

export interface WriteKey {
  headers(fingerprint: string): ReturnType<typeof idempotency>;
  failed(error: unknown): void;
  done(): void;
}

export interface WriteKeyOptions {
  readonly repeatable?: boolean;
}

const RETRY_WINDOW_MS = 10 * 60 * 1000;

// A write whose answer was lost may have committed, so its key stays until done or the request
// changes: a resend refused before the replay (409 in progress, 429, 401) must not drop it. A key
// the server holds for a different request can never replay, so that refusal always drops it.
// A repeatable write (one that replaces a whole value or makes a copy) can be sent again on purpose
// with the same body, so its key serves retries only: ten minutes after the last attempt, the same
// request is a new one.
export function writeKey({ repeatable = false }: WriteKeyOptions = {}): WriteKey {
  let keyed: Keyed | null = null;
  let uncertain = false;
  let last = 0;
  const forget = () => {
    keyed = null;
    uncertain = false;
  };
  return {
    headers(fingerprint) {
      if (repeatable && Date.now() - last >= RETRY_WINDOW_MS) forget();
      last = Date.now();
      const next = keyFor(keyed, fingerprint);
      if (next !== keyed) uncertain = false;
      keyed = next;
      return idempotency(keyed);
    },
    failed(error) {
      last = Date.now();
      if (errorCode(error) === 'idempotency_key_reused') return forget();
      if (isAmbiguous(error)) uncertain = true;
      else if (!uncertain) keyed = null;
    },
    done: forget,
  };
}

export function useWriteKey(options: WriteKeyOptions = {}): WriteKey {
  const [key] = useState(() => writeKey(options));
  return key;
}
