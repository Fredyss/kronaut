import type { Me } from '../../base/api/me.ts';
import { m } from '../../i18n/account.ts';

type Factor = Me['secondFactor'];

// Only the server decides; this is what the page says before the person confirms a removal.
export function whatIsLeft(
  totp: Factor['totp'],
  { counting, stale }: Factor['passkeys'],
): Factor['state'] {
  if (totp === 'on' || counting > 0) return 'working';
  return totp === 'off' || stale > 0 ? 'stuck' : 'none';
}

interface AfterRemovalProps {
  readonly left: Factor['state'];
  readonly none: string;
  readonly other: string;
}

export function AfterRemoval({ left, none, other }: AfterRemovalProps) {
  return (
    <>
      <p className="text-sm">{left === 'none' ? none : other}</p>
      {left === 'stuck' ? (
        <p role="note" className="rounded-md border bg-secondary px-3 py-2 text-sm">
          {m.factor_left_codes()}
        </p>
      ) : null}
    </>
  );
}
