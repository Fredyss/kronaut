import { Button, Modal } from '@kronaut/ui';
import { type FormEvent, useId, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { needsReauth } from '../../../base/api/errors.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { PasswordDialog } from '../../../records/auth/password-dialog.tsx';
import { useReauthenticate } from '../../../records/auth/reauthenticate.ts';
import type { Proof } from '../../../records/auth/second-factor.ts';
import { today } from '../draft.ts';
import type { ApiKey } from '../queries.ts';
import { type GrantDraft, GrantFields } from './grant-fields.tsx';
import { type GrantProblem, grantProblem, windowEndOf } from './grant-form.ts';
import { grantErrorMessage, useGrantStanding } from './writes.ts';

const DEFAULT_DAYS = 30;
const DEFAULT_DAILY_CAP = '3';

function emptyDraft(): GrantDraft {
  return {
    channelId: '',
    endDate: Temporal.PlainDate.from(today()).add({ days: DEFAULT_DAYS }).toString(),
    dailyCap: DEFAULT_DAILY_CAP,
  };
}

function useGrantForm(workspaceId: string, grantId: string, onClose: () => void) {
  const [draft, setDraft] = useState(emptyDraft);
  const [problem, setProblem] = useState<GrantProblem | null>(null);
  const grant = useGrantStanding(workspaceId, onClose);
  const reauth = useReauthenticate();
  const asking = needsReauth(grant.error);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    grant.reset();
    const found = grantProblem({ ...draft, today: today() });
    setProblem(found);
    if (found !== null) return;
    grant.mutate({
      grantId,
      channelIds: [draft.channelId],
      windowEnd: windowEndOf(draft.endDate, Temporal.Now.instant()),
      dailyCap: Number(draft.dailyCap.trim()),
    });
  };
  const confirm = (proof: Proof) => {
    reauth.mutate(proof, {
      onSuccess: () => {
        reauth.reset();
        if (grant.variables !== undefined) grant.mutate(grant.variables);
      },
    });
  };
  const closePassword = () => {
    grant.reset();
    reauth.reset();
  };
  return {
    draft,
    change: (change: Partial<GrantDraft>) => setDraft((current) => ({ ...current, ...change })),
    problem,
    submit,
    pending: grant.isPending || reauth.isPending,
    error: grant.error === null || asking ? null : grantErrorMessage(grant.error),
    password: asking
      ? {
          pending: reauth.isPending,
          error: reauth.error,
          confirm,
          close: closePassword,
        }
      : null,
  };
}

interface GrantStandingDialogProps {
  readonly workspaceId: string;
  readonly apiKey: ApiKey;
  onClose(): void;
}

export function GrantStandingDialog({ workspaceId, apiKey, onClose }: GrantStandingDialogProps) {
  const titleId = useId();
  const form = useGrantForm(workspaceId, apiKey.id, onClose);
  const close = () => {
    if (!form.pending) onClose();
  };
  return (
    <Modal labelledBy={titleId} onCancel={close}>
      <form noValidate onSubmit={form.submit} className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {integrationsText.integrations_standing_grant()}
        </h2>
        <p className="text-muted-foreground text-sm">
          {integrationsText.integrations_standing_explanation()}
        </p>
        <fieldset disabled={form.pending} className="contents">
          <GrantFields
            workspaceId={workspaceId}
            apiKey={apiKey}
            draft={form.draft}
            problem={form.problem}
            onChange={form.change}
          />
        </fieldset>
        {form.error === null ? null : (
          <p role="alert" className="text-destructive text-sm">
            {form.error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            {integrationsText.integrations_api_keys_cancel()}
          </Button>
          <Button type="submit" disabled={form.pending}>
            {integrationsText.integrations_standing_submit()}
          </Button>
        </div>
      </form>
      {form.password === null ? null : (
        <PasswordDialog
          body={integrationsText.integrations_standing_password()}
          pending={form.password.pending}
          error={form.password.error}
          onConfirm={form.password.confirm}
          onClose={form.password.close}
        />
      )}
    </Modal>
  );
}
