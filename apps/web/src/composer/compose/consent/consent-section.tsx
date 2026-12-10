import { m } from '../../../base/locale/i18n.ts';
import { ConsentPanels } from '../../../base/providers/tiktok/consent-panels.tsx';
import type { ComposeConsent } from './use-compose-consent.ts';

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

export function ConsentSection({
  consent,
  pending,
}: {
  readonly consent: ComposeConsent;
  readonly pending: boolean;
}) {
  if (consent.mode === 'approver') return <Note text={m.tiktok_approver_picks()} />;
  if (consent.mode === 'bound') return <Note text={m.tiktok_approver_chose()} />;
  return <ConsentPanels entries={consent.entries} disabled={pending} />;
}
