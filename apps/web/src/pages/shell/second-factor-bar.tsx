import { Button } from '@kronaut/ui';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { m } from '../../base/locale/i18n.ts';

const HIDE_MS = 7 * 24 * 60 * 60 * 1000;

function key(userId: string): string {
  return `kronaut:second-factor-hidden:${userId}`;
}

function hiddenNow(userId: string): boolean {
  try {
    return Number(localStorage.getItem(key(userId))) + HIDE_MS > Date.now();
  } catch {
    return false;
  }
}

export default function SecondFactorBar({ userId }: { readonly userId: string }) {
  const [hidden, setHidden] = useState(() => hiddenNow(userId));
  if (hidden) return null;
  const hide = () => {
    try {
      localStorage.setItem(key(userId), String(Date.now()));
    } catch {}
    setHidden(true);
  };
  return (
    <aside
      aria-label={m.factor_bar_text()}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b bg-secondary px-4 py-2 text-sm md:px-6"
    >
      <Link to="/settings/account" className="font-medium underline underline-offset-4">
        {m.factor_bar_text()}
      </Link>
      <Button type="button" size="sm" variant="ghost" className="ml-auto" onClick={hide}>
        {m.factor_bar_hide()}
      </Button>
    </aside>
  );
}
