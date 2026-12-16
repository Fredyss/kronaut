import { useState } from 'react';
import { isAmbiguous } from './errors.ts';
import { idempotency, type Keyed, keyFor } from './idempotency.ts';

export interface WriteKey {
  headers(fingerprint: string): ReturnType<typeof idempotency>;
  failed(error: unknown): void;
  done(): void;
}

// A write whose answer was lost may have committed, so its key stays until done or the request
// changes: a resend refused before the replay (409 in progress, 429, 401) must not drop it.
export function writeKey(): WriteKey {
  let keyed: Keyed | null = null;
  let uncertain = false;
  return {
    headers(fingerprint) {
      const next = keyFor(keyed, fingerprint);
      if (next !== keyed) uncertain = false;
      keyed = next;
      return idempotency(keyed);
    },
    failed(error) {
      if (isAmbiguous(error)) uncertain = true;
      else if (!uncertain) keyed = null;
    },
    done() {
      keyed = null;
      uncertain = false;
    },
  };
}

export function useWriteKey(): WriteKey {
  const [key] = useState(writeKey);
  return key;
}
