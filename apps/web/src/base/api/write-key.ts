import { useState } from 'react';
import { errorCode, isAmbiguous } from './errors.ts';
import { idempotency, type Keyed, keyFor } from './idempotency.ts';

export interface WriteKey {
  headers(fingerprint: string): ReturnType<typeof idempotency>;
  failed(error: unknown): void;
  done(): void;
}

// A write whose answer was lost may have committed, so its key stays until done or the request
// changes: a resend refused before the replay (409 in progress, 429, 401) must not drop it. A key
// the server holds for a different request can never replay, so that refusal always drops it.
export function writeKey(): WriteKey {
  let keyed: Keyed | null = null;
  let uncertain = false;
  const forget = () => {
    keyed = null;
    uncertain = false;
  };
  return {
    headers(fingerprint) {
      const next = keyFor(keyed, fingerprint);
      if (next !== keyed) uncertain = false;
      keyed = next;
      return idempotency(keyed);
    },
    failed(error) {
      if (errorCode(error) === 'idempotency_key_reused') return forget();
      if (isAmbiguous(error)) uncertain = true;
      else if (!uncertain) keyed = null;
    },
    done: forget,
  };
}

export function useWriteKey(): WriteKey {
  const [key] = useState(writeKey);
  return key;
}
