import type { ReactNode } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { Logo } from '../../base/ui/logo.tsx';

export function AuthLayout({ children }: { readonly children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6">
      <p className="flex items-center gap-3 font-semibold text-2xl tracking-tight">
        <Logo />
        {m.app_name()}
      </p>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
