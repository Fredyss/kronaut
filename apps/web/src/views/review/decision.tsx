import { reviewDecide } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { m } from '../../i18n/review.ts';
import { type ReviewApproval, refreshReview } from './reviewer-queries.ts';

type Choice = 'approve' | 'reject' | 'request_changes';

const DECIDED: Readonly<Record<Choice, () => string>> = {
  approve: () => m.review_decided_approve(),
  reject: () => m.review_decided_reject(),
  request_changes: () => m.review_decided_request_changes(),
};

function decideProblem(error: unknown): string {
  const status = errorStatus(error);
  if (status === 409 || status === 404) return m.review_decide_closed();
  if (status === 403) return m.review_decide_refused();
  return m.review_decide_failed();
}

interface DecisionProps {
  readonly approval: ReviewApproval;
  readonly verified: boolean;
}

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

export function Decision({ approval, verified }: DecisionProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const decide = useMutation({
    mutationFn: (decision: Choice) =>
      reviewDecide({ client, path: { requestId: approval.requestId }, body: { decision } }),
    meta: { authAttempt: true },
    onSettled: () => refreshReview(queryClient),
  });
  const decided = approval.yourDecision;
  return (
    <section className="flex flex-col gap-2 rounded-md border p-3">
      <h3 className="font-medium text-sm">{m.review_approval_title()}</h3>
      {approval.note === null ? null : (
        <Note text={m.review_approval_note({ note: approval.note })} />
      )}
      {decided === null ? null : (
        <p role="status" className="text-sm">
          {DECIDED[decided]()}
        </p>
      )}
      {approval.needsConsent ? <Note text={m.review_needs_consent()} /> : null}
      {approval.creatorVoted && !approval.needsConsent ? (
        <Note text={m.review_creator_voted()} />
      ) : null}
      {decide.error === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {decideProblem(decide.error)}
        </p>
      )}
      {decided !== null ? null : (
        <>
          {verified ? null : <Note text={m.review_verify_to_decide()} />}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!verified || approval.needsConsent || decide.isPending}
              onClick={() => decide.mutate('approve')}
            >
              {m.review_approve()}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!verified || decide.isPending}
              onClick={() => decide.mutate('request_changes')}
            >
              {m.review_request_changes()}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!verified || decide.isPending}
              onClick={() => decide.mutate('reject')}
            >
              {m.review_reject()}
            </Button>
          </div>
          {decide.isPending ? <Note text={m.review_deciding()} /> : null}
        </>
      )}
    </section>
  );
}
