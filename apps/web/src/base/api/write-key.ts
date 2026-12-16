import { useState } from 'react';
import { isAmbiguous } from './errors.ts';
import { idempotency, type Keyed, keyFor } from './idempotency.ts';

export interface WriteKey {
  headers(fingerprint: string): ReturnType<typeof idempotency>;
  failed(error: unknown): void;
  done(): void;
}

// A write whose answer was lost may have committed, so its resend must replay under the same key.
export function writeKey(): WriteKey {
  let keyed: Keyed | null = null;
  return {
    headers(fingerprint) {
      keyed = keyFor(keyed, fingerprint);
      return idempotency(keyed);
    },
    failed(error) {
      if (!isAmbiguous(error)) keyed = null;
    },
    done() {
      keyed = null;
    },
  };
}

export function useWriteKey(): WriteKey {
  const [key] = useState(writeKey);
  return key;
}
