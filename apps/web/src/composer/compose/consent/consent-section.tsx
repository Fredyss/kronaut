import { m } from '../../../base/locale/i18n.ts';
import { brandedContent } from '../../../base/providers/tiktok/consent.ts';
import { ConsentNotice } from '../../../base/providers/tiktok/consent-notice.tsx';
import { ConsentPanel } from '../../../base/providers/tiktok/consent-panel.tsx';
import { m as composeText } from '../../../i18n/compose.ts';
import type { ComposeConsent } from './use-compose-consent.ts';

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

interface ConsentSectionProps {
  readonly id: string;
  readonly consent: ComposeConsent;
  readonly pending: boolean;
}

export function ConsentSection({ id, consent, pending }: ConsentSectionProps) {
  if (consent.mode === 'approver') return <Note text={m.tiktok_approver_picks()} />;
  if (consent.mode === 'bound') return <Note text={m.tiktok_approver_chose()} />;
  if (consent.entries.length === 0) return null;
  return (
    <div id={id} tabIndex={-1} className="flex scroll-mt-6 flex-col gap-3 outline-none">
      {consent.entries.map((entry) => (
        <ConsentPanel key={entry.channel.id} entry={entry} disabled={pending} />
      ))}
    </div>
  );
}

interface ConsentStatusProps {
  readonly id: string;
  readonly consent: ComposeConsent;
  onShow(): void;
}

export function ConsentStatus({ id, consent, onShow }: ConsentStatusProps) {
  if (consent.entries.length === 0) return null;
  return (
    <div className="flex flex-col items-start gap-1.5">
      {consent.ready ? null : (
        <button
          id={id}
          type="button"
          onClick={onShow}
          className="flex items-center gap-2 rounded-sm font-medium text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-waiting" />
          {composeText.compose_consent_first()}
        </button>
      )}
      <ConsentNotice branded={consent.entries.some((entry) => brandedContent(entry.choices))} />
    </div>
  );
}
