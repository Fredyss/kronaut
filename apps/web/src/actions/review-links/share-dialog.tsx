import { Button, Modal, SecretDialog } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useId, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import {
  detailCodes,
  errorCode,
  errorDetails,
  errorStatus,
  needsReauth,
} from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { browserTimeZone } from '../../base/locale/browser.ts';
import { useLocale } from '../../base/locale/context.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { approvalPolicyQuery, reviewerApprovals } from '../../records/approval-policy/queries.ts';
import { PasswordDialog } from '../../records/auth/password-dialog.tsx';
import { useReauthenticate } from '../../records/auth/reauthenticate.ts';
import type { Proof } from '../../records/auth/second-factor.ts';
import { type FieldErrors, problemText, ShareFields } from './share-fields.tsx';
import {
  type CreateBody,
  emptyDraft,
  expiryBounds,
  reviewUrl,
  type ShareDraft,
  type ShareField,
  type ShareProblem,
  shareBody,
  shareProblems,
} from './share-form.ts';
import { useCreateReviewLink } from './writes.ts';

interface Made {
  readonly url: string;
  readonly email: string;
  readonly invited: boolean;
}

const FIELD_CODES: Readonly<Record<string, readonly [keyof FieldErrors, () => string]>> = {
  is_member: ['email', () => calendarText.calendar_share_is_member()],
  in_past: ['expiry', () => calendarText.calendar_share_expiry_range()],
  too_long: ['expiry', () => calendarText.calendar_share_expiry_range()],
  mail_unavailable: ['decide', () => calendarText.calendar_share_mail_unavailable()],
};

function emailRefused(error: unknown): boolean {
  const status = errorStatus(error);
  return (
    (status === 400 || status === 422) &&
    errorDetails(error).some((detail) => detail.path === 'body.inviteeEmail')
  );
}

function serverErrors(error: unknown, canDecide: boolean) {
  const fields: FieldErrors = {};
  if (emailRefused(error)) fields.email = calendarText.calendar_share_email_invalid();
  for (const code of detailCodes(error)) {
    const field = FIELD_CODES[code];
    if (field !== undefined) fields[field[0]] = field[1]();
  }
  if (Object.keys(fields).length > 0) return { fields, general: null };
  const codes = detailCodes(error);
  if (codes.includes('no_destinations')) {
    return { fields, general: calendarText.calendar_share_no_destinations() };
  }
  if (codes.includes('not_found')) {
    return { fields, general: calendarText.calendar_share_not_found() };
  }
  if (errorStatus(error) === 403) {
    const general = canDecide
      ? calendarText.calendar_share_forbidden_decide()
      : calendarText.calendar_share_forbidden();
    return { fields, general };
  }
  return { fields, general: apiErrorMessage(errorCode(error)) };
}

function fieldErrors(
  problems: Partial<Record<ShareField, ShareProblem>>,
  checked: boolean,
  server: FieldErrors | undefined,
): FieldErrors {
  const errors: FieldErrors = { ...server };
  if (!checked) return errors;
  for (const field of ['email', 'expiry'] as const) {
    const problem = problems[field];
    if (problem !== undefined) errors[field] = problemText(problem);
  }
  return errors;
}

function useCreate(workspaceId: string, onMade: (made: Made) => void) {
  const create = useCreateReviewLink(workspaceId);
  const reauth = useReauthenticate();
  const send = (body: CreateBody) =>
    create.mutate(body, {
      onSuccess: (link) =>
        onMade({
          url: reviewUrl(window.location.origin, link.token),
          email: link.inviteeEmail,
          invited: link.invited,
        }),
    });
  const password = needsReauth(create.error)
    ? {
        pending: reauth.isPending,
        error: reauth.error,
        confirm: (value: Proof) =>
          reauth.mutate(value, {
            onSuccess: () => {
              reauth.reset();
              if (create.variables !== undefined) send(create.variables);
            },
          }),
        close: () => {
          create.reset();
          reauth.reset();
        },
      }
    : null;
  return { create, send, password, pending: create.isPending || reauth.isPending };
}

function useShareForm(
  workspaceId: string,
  postIds: readonly string[],
  onMade: (made: Made) => void,
) {
  const { locale } = useLocale();
  const [now] = useState(() => Temporal.Now.zonedDateTimeISO(browserTimeZone()));
  const [draft, setDraft] = useState<ShareDraft>(() => emptyDraft(locale, now.toPlainDate()));
  const [checked, setChecked] = useState(false);
  const { create, send, password, pending } = useCreate(workspaceId, onMade);
  const problems = shareProblems(draft, now);
  const server =
    create.error === null || password !== null ? null : serverErrors(create.error, draft.canDecide);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setChecked(true);
    create.reset();
    if (Object.keys(problems).length > 0) return;
    send(shareBody(draft, postIds, browserTimeZone()));
  };
  return {
    draft,
    change: (change: Partial<ShareDraft>) => setDraft((current) => ({ ...current, ...change })),
    bounds: expiryBounds(now),
    errors: fieldErrors(problems, checked, server?.fields),
    general: server?.general ?? null,
    pending,
    submit,
    password,
  };
}

interface ShareDialogProps {
  readonly workspaceId: string;
  readonly postIds: readonly string[];
  onClose(): void;
  onShared?: (() => void) | undefined;
}

function MadeDialog({ made, onClose }: { readonly made: Made; onClose(): void }) {
  return (
    <SecretDialog
      secret={made.url}
      title={calendarText.calendar_share_ready_title()}
      once={
        made.invited
          ? calendarText.calendar_share_invited({ email: made.email })
          : calendarText.calendar_share_not_invited({ email: made.email })
      }
      labels={{
        copy: calendarText.calendar_share_copy(),
        copied: calendarText.calendar_share_copied(),
        copyFailed: calendarText.calendar_share_copy_failed(),
        done: calendarText.calendar_share_done(),
      }}
      onClose={onClose}
    >
      <p>{calendarText.calendar_share_once()}</p>
    </SecretDialog>
  );
}

export function ShareDialog({ workspaceId, postIds, onClose, onShared }: ShareDialogProps) {
  const titleId = useId();
  const policy = useQuery(approvalPolicyQuery(useApiClient(), workspaceId)).data;
  const [made, setMade] = useState<Made | null>(null);
  const form = useShareForm(workspaceId, postIds, (link) => {
    setMade(link);
    onShared?.();
  });
  if (made !== null) return <MadeDialog made={made} onClose={onClose} />;
  const close = () => {
    if (!form.pending) onClose();
  };
  return (
    <Modal labelledBy={titleId} onCancel={close}>
      <form noValidate onSubmit={form.submit} className="flex flex-col gap-4">
        <h2 id={titleId} className="font-medium text-lg">
          {calendarText.calendar_share_action()}
        </h2>
        <p className="text-muted-foreground text-sm">
          {form.draft.canComment
            ? calendarText.calendar_share_intro({ count: postIds.length })
            : calendarText.calendar_share_intro_view({ count: postIds.length })}
        </p>
        <fieldset disabled={form.pending} className="contents">
          <ShareFields
            approvals={policy === undefined ? undefined : reviewerApprovals(policy)}
            draft={form.draft}
            errors={form.errors}
            bounds={form.bounds}
            onChange={form.change}
          />
        </fieldset>
        {form.general === null ? null : (
          <p role="alert" className="text-destructive text-sm">
            {form.general}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            {calendarText.calendar_share_cancel()}
          </Button>
          <Button type="submit" disabled={form.pending}>
            {calendarText.calendar_share_submit()}
          </Button>
        </div>
      </form>
      {form.password === null ? null : (
        <PasswordDialog
          body={calendarText.calendar_share_password()}
          pending={form.password.pending}
          error={form.password.error}
          onConfirm={form.password.confirm}
          onClose={form.password.close}
        />
      )}
    </Modal>
  );
}
