import { Button } from '@kronaut/ui';
import { errorCode } from '../../base/api/errors.ts';
import { m } from '../../i18n/settings.ts';
import { useSetupLink } from './requests.ts';

function outcome(mail: ReturnType<typeof useSetupLink>): string | null {
  if (mail.data === true) return m.factor_link_sent();
  if (mail.data === false) return m.factor_link_unsent();
  if (mail.error === null) return null;
  return errorCode(mail.error) === 'rate_limited' ? m.factor_link_wait() : m.factor_link_unsent();
}

export function MailLink() {
  const mail = useSetupLink();
  const text = outcome(mail);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        type="button"
        size="sm"
        disabled={mail.isPending || mail.data === true}
        onClick={() => mail.mutate()}
      >
        {m.factor_link_send()}
      </Button>
      <p role="status" className="text-sm empty:hidden">
        {text}
      </p>
    </div>
  );
}
