import { reviewDecide } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../../base/api/client.ts';
import { ContentWarnings } from '../../base/ui/content-warnings.tsx';
import { m } from '../../i18n/review.ts';
import { keptKey } from './drafts.ts';
import { type Choice, isProblem, type Outcome, outcomeText, problemOf } from './outcome.ts';
import { type ReviewApproval, refreshReview } from './reviewer-queries.ts';

interface DecisionProps {
  readonly approval: ReviewApproval;
  readonly verified: boolean;
  readonly locked: boolean;
  readonly outcome: Outcome | null;
  readonly onOutcome: (outcome: Outcome) => void;
}

function Note({ text }: { readonly text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

interface ChoicesProps {
  readonly disabled: boolean;
  readonly approvable: boolean;
  readonly onChoose: (choice: Choice) => void;
}

function Choices({ disabled, approvable, onChoose }: ChoicesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        size="sm"
        disabled={disabled || !approvable}
        onClick={() => onChoose('approve')}
      >
        {m.review_approve()}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => onChoose('request_changes')}
      >
        {m.review_request_changes()}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={() => onChoose('reject')}
      >
        {m.review_reject()}
      </Button>
    </div>
  );
}

function decidedOf(approval: ReviewApproval, outcome: Outcome | null): Choice | null {
  if (approval.yourDecision !== null) return approval.yourDecision;
  if (outcome === null || isProblem(outcome)) return null;
  return outcome.kind as Choice;
}

function problemShown(
  approval: ReviewApproval,
  outcome: Outcome | null,
  verified: boolean,
): Outcome | null {
  if (approval.yourDecision !== null) return null;
  if (outcome === null || !isProblem(outcome)) return null;
  if (outcome.kind === 'code_expired' && verified) return null;
  return outcome;
}

function moveText(toleranceMin: number | null): string | null {
  if (toleranceMin === null) return m.review_no_time_bound();
  return toleranceMin === 0 ? null : m.review_may_move({ count: toleranceMin });
}

function canApprove(approval: ReviewApproval): boolean {
  return !approval.needsConsent && !approval.creatorRequested;
}

function voteText(approval: ReviewApproval): string | null {
  if (!approval.policyAllows) return approval.yourDecision === null ? m.review_policy_off() : null;
  if (approval.needsConsent) return m.review_needs_consent();
  if (approval.creatorRequested) return m.review_creator_requested();
  return approval.creatorVoted ? m.review_creator_voted() : null;
}

function Notes({ approval }: { readonly approval: ReviewApproval }) {
  const texts = [
    moveText(approval.toleranceMin),
    approval.hasUnseenSettings && approval.warnings?.settings !== true
      ? m.review_unseen_settings()
      : null,
    voteText(approval),
  ];
  return (
    <>
      {approval.note === null ? null : (
        <figure className="flex flex-col gap-1 text-sm">
          <figcaption className="font-medium">{m.review_note_title()}</figcaption>
          <blockquote dir="auto" className="whitespace-pre-wrap break-words border-s-2 ps-3">
            {approval.note}
          </blockquote>
        </figure>
      )}
      {texts
        .filter((text) => text !== null)
        .map((text) => (
          <Note key={text} text={text} />
        ))}
    </>
  );
}

export function Decision({ approval, verified, locked, outcome, onOutcome }: DecisionProps) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const key = [keptKey('decision', approval.requestId)];
  // The page can be rebuilt while a decision is on its way.
  const isDeciding = useIsMutating({ mutationKey: key }) > 0;
  const decide = useMutation({
    mutationKey: key,
    mutationFn: (decision: Choice) =>
      reviewDecide({ client, path: { requestId: approval.requestId }, body: { decision } }),
    meta: { authAttempt: true },
    onMutate: () => (kind: Outcome['kind']) => onOutcome({ requestId: approval.requestId, kind }),
    onSuccess: (_result, choice, tell) => tell(choice),
    onError: (error, _choice, tell) => tell?.(problemOf(error)),
    onSettled: () => refreshReview(queryClient),
  });
  const problem = problemShown(approval, outcome, verified);
  const decided = decidedOf(approval, outcome);
  return (
    <section className="flex flex-col gap-2 rounded-md border p-3">
      <h3 className="font-medium text-sm">{m.review_approval_title()}</h3>
      <Notes approval={approval} />
      {approval.warnings === null ? null : <ContentWarnings warnings={approval.warnings} />}
      {decided === null ? null : (
        <p role="status" className="text-sm">
          {outcomeText({ requestId: approval.requestId, kind: decided })}
        </p>
      )}
      {problem === null || isDeciding ? null : (
        <p role="alert" className="text-destructive text-sm">
          {outcomeText(problem)}
        </p>
      )}
      {decided !== null || !approval.policyAllows ? null : locked ? (
        <Note text={m.review_decide_locked()} />
      ) : (
        <>
          {verified ? null : <Note text={m.review_verify_to_decide()} />}
          <Choices
            disabled={!verified || isDeciding}
            approvable={canApprove(approval)}
            onChoose={(choice) => decide.mutate(choice)}
          />
          {isDeciding ? <Note text={m.review_deciding()} /> : null}
        </>
      )}
    </section>
  );
}
