import { buttonVariants } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { Kind } from './choose-step.tsx';

export function Panel({ children }: { readonly children: ReactNode }) {
  return <div className="px-6 py-4">{children}</div>;
}

export function SetUpLinkTo({ add, label }: { readonly add?: Kind; readonly label: string }) {
  return (
    <Link
      to="/second-factor"
      search={add === undefined ? {} : { add }}
      className={buttonVariants({ variant: 'outline', size: 'sm' })}
    >
      {label}
    </Link>
  );
}
