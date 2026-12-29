import type { ReactNode } from 'react';
import { Muted } from '../status-badge.tsx';
import { CopyButton } from './copy-button.tsx';

export function Block({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

export function CopyableCode({
  label,
  code,
  hint,
  copyLabel,
}: {
  readonly label?: string;
  readonly code: string;
  readonly hint?: string | undefined;
  readonly copyLabel: string;
}) {
  return (
    <Block>
      {label === undefined ? null : <p className="font-medium">{label}</p>}
      <code className="[overflow-wrap:anywhere] rounded bg-muted px-2 py-1 font-mono text-xs">
        {code}
      </code>
      {hint === undefined ? null : <Muted>{hint}</Muted>}
      <CopyButton text={code} label={copyLabel} />
    </Block>
  );
}
