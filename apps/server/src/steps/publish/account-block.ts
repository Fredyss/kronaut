import type { StateReason } from '@kronaut/core';

const BLOCK_OF: Readonly<Record<string, StateReason>> = {
  needs_reauth: 'account_needs_reauth',
  disconnected: 'account_disconnected',
  disabled: 'account_disabled',
};

export function accountBlockOf(status: string): StateReason | null {
  return BLOCK_OF[status] ?? null;
}
