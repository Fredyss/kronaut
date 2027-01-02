import { detailCodes, errorCode } from '../../base/api/errors.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { issueMessage } from '../../composer/compose/issues.ts';
import { m as postText } from '../../i18n/post.ts';
import { postRefusal } from '../../records/posts/refusal.ts';
import { type ApprovalRequest, denyCode } from './queries.ts';

export function stateLabel(state: ApprovalRequest['state']): string {
  switch (state) {
    case 'open':
      return postText.approval_state_open();
    case 'approved':
      return postText.approval_state_approved();
    case 'rejected':
      return postText.approval_state_rejected();
    case 'voided':
      return postText.approval_state_voided();
    case 'withdrawn':
      return postText.approval_state_withdrawn();
    case 'revoked':
      return postText.approval_state_revoked();
  }
}

export function voidReasonLabel(reason: NonNullable<ApprovalRequest['voidReason']>): string {
  switch (reason) {
    case 'content_changed':
      return postText.approval_void_content();
    case 'destinations_changed':
      return postText.approval_void_destinations();
    case 'schedule_changed':
      return postText.approval_void_schedule();
    case 'policy_changed':
      return postText.approval_void_policy();
    case 'post_deleted':
      return postText.approval_void_post_deleted();
  }
}

export function approvalErrorMessage(
  error: unknown,
  onConflict: () => string = postText.approval_error_closed,
): string {
  if (postRefusal(error) === 'outside_approved_schedule') return m.approval_outside_schedule();
  switch (denyCode(error)) {
    case 'approval_required':
      return postText.approval_changed_after();
    case 'not_approver':
      return postText.approval_not_approver();
    case 'self_approval':
      return postText.approval_self();
    case 'reauth_required':
      return m.approval_reauth_body();
    case 'conflict':
      return onConflict();
    case 'version_conflict':
      return m.compose_error_conflict();
  }
  const detail = detailCodes(error)[0];
  return detail === undefined ? apiErrorMessage(errorCode(error)) : issueMessage(detail);
}
