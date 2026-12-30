import { buttonVariants } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { m } from '../../base/locale/i18n.ts';
import type { ProofWays } from './second-factor.ts';

type Session = Pick<ProofWays, 'setUp'>;

export function stalePasskeysText({ setUp }: Session): string {
  return setUp ? m.reauth_passkey_stale_set_up() : m.reauth_passkey_stale();
}

export function SetUpLink({ setUp }: Session) {
  if (!setUp) return null;
  return (
    <Link to="/second-factor" className={buttonVariants({ size: 'sm' })}>
      {m.reauth_set_up()}
    </Link>
  );
}
