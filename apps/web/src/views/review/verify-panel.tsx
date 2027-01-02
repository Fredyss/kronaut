import { reviewCode, reviewVerify } from '@kronaut/sdk';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useId } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../i18n/review.ts';
import { CODE_DRAFT, CODE_SENT, sameLink, useDraft } from './drafts.ts';
import { canDecideNow, type ReviewSession, reasonOf, refreshReview } from './reviewer-queries.ts';

function sendProblem(reason: string): string {
  if (reason === 'rate_limited') return m.review_code_wait();
  if (reason === 'unavailable') return m.review_code_unavailable();
  return m.review_code_failed();
}

function verifyProblem(reason: string): string {
  if (reason === 'invalid') return m.review_code_wrong();
  if (reason === 'no_code') return m.review_code_none();
  return m.review_code_failed();
}

function Alert({ text }: { readonly text: string | null }) {
  if (text === null) return null;
  return (
    <p role="alert" className="text-destructive text-sm">
      {text}
    </p>
  );
}

export function VerifyPanel({ session }: { readonly session: ReviewSession }) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const format = useFormat(null);
  const codeId = useId();
  const [sentFlag, setSentFlag] = useDraft(CODE_SENT);
  const [code, setCode] = useDraft(CODE_DRAFT);
  const sent = sentFlag !== '';
  const send = useMutation({
    mutationFn: () => reviewCode({ client }),
    meta: { authAttempt: true },
    onMutate: sameLink,
    onSuccess: (_sent, _nothing, isSameLink) => {
      if (isSameLink()) setSentFlag('1');
    },
    onError: (error) => {
      if (reasonOf(error) === 'locked' || errorStatus(error) === 401)
        void refreshReview(queryClient);
    },
  });
  const verify = useMutation({
    mutationFn: (value: string) => reviewVerify({ client, body: { code: value } }),
    meta: { authAttempt: true },
    onMutate: sameLink,
    onSuccess: (_verified, _code, isSameLink) => {
      if (!isSameLink()) return;
      setSentFlag('');
      setCode('');
    },
    onSettled: () => refreshReview(queryClient),
  });

  if (session.locked) {
    return (
      <p role="status" className="rounded-md border border-destructive p-4 text-sm">
        {m.review_locked()}
      </p>
    );
  }
  if (canDecideNow(session, Date.now()) && session.verifiedUntil !== null) {
    return (
      <p role="status" className="rounded-md border p-4 text-sm">
        {m.review_verified_until({ time: format(session.verifiedUntil) })}
      </p>
    );
  }
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const entered = code.trim();
    if (/^\d{6}$/.test(entered)) verify.mutate(entered);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.review_verify_title()}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm">{m.review_verify_body()}</p>
        <Alert text={send.error === null ? null : sendProblem(reasonOf(send.error))} />
        <Button
          type="button"
          variant={sent ? 'outline' : 'default'}
          disabled={send.isPending}
          onClick={() => send.mutate()}
          className="self-start"
        >
          {send.isPending ? m.review_sending_code() : m.review_send_code()}
        </Button>
        {sent ? (
          <form className="flex flex-col gap-2" onSubmit={submit}>
            <p role="status" className="text-muted-foreground text-sm">
              {m.review_code_sent()}
            </p>
            <Alert text={verify.error === null ? null : verifyProblem(reasonOf(verify.error))} />
            <Label htmlFor={codeId}>{m.review_code_label()}</Label>
            <div className="flex gap-2">
              <Input
                id={codeId}
                name="code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                required
                className="max-w-40"
              />
              <Button type="submit" disabled={verify.isPending}>
                {verify.isPending ? m.review_verifying() : m.review_verify()}
              </Button>
            </div>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
}
