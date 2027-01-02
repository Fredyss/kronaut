import { ApiRequestError } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { errorDetails, errorStatus, isUnauthenticated } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { m } from '../../../base/locale/i18n.ts';
import { m as composeText } from '../../../i18n/compose.ts';
import type { Channel } from '../../../records/channels/queries.ts';
import { needsApproval, postRefusal } from '../../../records/posts/refusal.ts';
import { destinationIndex, issueMessage } from '../issues.ts';
import {
  isStalePick,
  MarkedImageError,
  PastTimeError,
  RepeatedImageError,
  type SubmitError,
  type SubmitStep,
  type SubmitTarget,
} from './submit-error.ts';

const VARIANT_PATH = /(?:^|\.)variants\.(\d+)(?:\.|$)/;

function variantIndex(path: string): number | null {
  const match = VARIANT_PATH.exec(path);
  return match?.[1] === undefined ? null : Number(match[1]);
}

const MOMENT_PATH = /\.cover\.atMs$/;
const FILE_GONE: ReadonlySet<string> = new Set(['media_cleared', 'media_damaged']);

function detailMessage({ path, code }: { readonly path: string; readonly code: string }): string {
  if (isStalePick({ path, code })) return composeText.compose_issue_group_changed();
  // A moment needs the file even for a draft, so adding the video again isn't the only way out.
  if (MOMENT_PATH.test(path) && FILE_GONE.has(code)) return composeText.compose_issue_moment_gone();
  return issueMessage(code);
}

type ChannelName = (target: SubmitTarget | undefined) => string | null;

function uploadLine({ image, cause }: SubmitError, channel: string | null): string {
  if (image?.cover === true) {
    return channel === null
      ? composeText.compose_error_cover_upload()
      : composeText.compose_error_cover_upload_channel({ channel });
  }
  const position = (image?.index ?? 0) + 1;
  if (cause instanceof RepeatedImageError) {
    const message = composeText.compose_error_image_twice({ position, first: cause.first + 1 });
    return channel === null ? message : m.compose_issue_on_channel({ channel, message });
  }
  return channel === null
    ? composeText.compose_error_upload({ position })
    : composeText.compose_error_upload_channel({ position, channel });
}

function markedLine({ image }: SubmitError): string {
  return image?.cover === true
    ? composeText.compose_error_cover_ai_marked()
    : composeText.compose_error_ai_marked({ position: (image?.index ?? 0) + 1 });
}

function uploadHeadline(error: SubmitError, nameOf: ChannelName): string {
  const variant = error.image?.variant ?? null;
  const channel =
    variant === null ? null : nameOf(error.destinations.find((d) => d.variant === variant));
  return uploadLine(error, channel);
}

function tagHeadline(step: SubmitStep): string | null {
  if (step === 'tags') return composeText.compose_error_tags();
  if (step === 'tags_opened') return composeText.compose_error_tags_opened();
  return step === 'tags_unscheduled' ? composeText.compose_error_tags_unscheduled() : null;
}

function causeMessage(cause: unknown): string {
  if (isUnauthenticated(cause)) return m.login_session_expired();
  return apiErrorMessage(cause instanceof ApiRequestError ? cause.code : 'unavailable');
}

function failureHeadline(error: SubmitError, nameOf: ChannelName): string {
  const cause = error.cause;
  const tags = tagHeadline(error.step);
  if (tags !== null) return tags;
  if (cause instanceof MarkedImageError) return markedLine(error);
  if (cause instanceof PastTimeError) return issueMessage('in_past');
  if (error.step === 'upload') return uploadHeadline(error, nameOf);
  const refusal = postRefusal(cause);
  if (refusal === 'outside_approved_schedule') return m.approval_outside_schedule();
  if (refusal === 'in_past' || refusal === 'invalid') return composeText.compose_error_fix();
  if (refusal === 'approval_required') return composeText.compose_error_approval_required();
  if (refusal === 'conflict') return m.approval_error_waiting();
  if (cause instanceof ApiRequestError && cause.code === 'version_conflict') {
    return m.compose_error_conflict();
  }
  return causeMessage(cause);
}

// Only a scheduled post is unscheduled, so a conflict there means it stopped being scheduled meanwhile.
function postChanged(error: SubmitError, code: string | null): boolean {
  return code === 'version_conflict' || (code === 'conflict' && error.step === 'unschedule');
}

// What the headline leaves out: why an upload failed, and that the tags can't be saved before the next sign-in.
function reasonOf(error: SubmitError): string | null {
  const { cause } = error;
  if (tagHeadline(error.step) !== null && isUnauthenticated(cause))
    return m.login_session_expired();
  if (error.step !== 'upload') return null;
  if (cause instanceof MarkedImageError || cause instanceof RepeatedImageError) return null;
  const status = errorStatus(cause);
  if (status === 415) return issueMessage('mime_unsupported');
  if (status === 413) return issueMessage('file_too_large');
  return causeMessage(cause);
}

export function Failure({
  error,
  channels,
  onReload,
}: {
  readonly error: SubmitError;
  readonly channels: readonly Channel[];
  readonly onReload?: (() => void) | undefined;
}) {
  const details = needsApproval(error.cause) ? [] : errorDetails(error.cause);
  const reason = reasonOf(error);
  const code = error.cause instanceof ApiRequestError ? error.cause.code : null;
  const changed = onReload !== undefined && postChanged(error, code);
  const nameOf: ChannelName = (target) =>
    channels.find((channel) => channel.id === target?.accountId)?.displayName ?? null;
  const channelName = (path: string): string | null => {
    const index = destinationIndex(path);
    if (index !== null) return nameOf(error.destinations[index]);
    const variant = variantIndex(path);
    return variant === null ? null : nameOf(error.destinations.find((d) => d.variant === variant));
  };
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-4 text-sm"
    >
      <p className="font-medium text-destructive">
        {changed ? composeText.compose_error_post_changed() : failureHeadline(error, nameOf)}
      </p>
      {reason === null ? null : <p>{reason}</p>}
      {error.unscheduled ? <p>{composeText.compose_error_now_draft()}</p> : null}
      {changed ? (
        <div>
          <Button type="button" size="sm" variant="outline" onClick={onReload}>
            {composeText.compose_reload_post()}
          </Button>
        </div>
      ) : null}
      {details.length === 0 ? null : (
        <ul className="list-disc pl-5">
          {details.map((detail) => {
            const channel = channelName(detail.path);
            const message = detailMessage(detail);
            return (
              <li key={`${detail.path}|${detail.code}`}>
                {channel === null ? message : m.compose_issue_on_channel({ channel, message })}
              </li>
            );
          })}
        </ul>
      )}
      {code === null ? null : (
        <details className="text-muted-foreground">
          <summary className="cursor-pointer">{m.technical_details()}</summary>
          <ul className="mt-1 font-mono text-xs">
            <li>{code}</li>
            {details.map((detail) => (
              <li key={`${detail.path}|${detail.code}`}>
                {detail.path}: {detail.code}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
