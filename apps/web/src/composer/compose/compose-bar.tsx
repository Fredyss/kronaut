import { Button, cn } from '@kronaut/ui';
import { lazy, type ReactNode, Suspense, useId, useState } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { providerUi } from '../../base/providers/ui.ts';
import { Icon } from '../../base/ui/icon.tsx';
import { m as composeText } from '../../i18n/compose.ts';
import { ANALYTICS_ROLES } from '../../records/analytics/roles.ts';
import { DuplicateConfirm } from '../../records/posts/duplicate-confirm.tsx';
import { coveredBy } from '../../records/standing-approvals/covered.ts';
import { StandingNotice } from '../../records/standing-approvals/notice.tsx';
import { ConsentStatus } from './consent/consent-section.tsx';
import { EditNotes } from './edit-notes.tsx';
import { Failure } from './submit/failure.tsx';
import type { OpenedCompose, useComposeForm } from './use-compose-form.ts';
import { REPEAT_ROLES } from './when/repeat.ts';
import { submitLabel } from './when/when.ts';
import { ModeOption, WhenFieldset } from './when/when-fieldset.tsx';
import { WhenSummary } from './when/when-summary.tsx';

const TimeSuggestions = lazy(() =>
  import('./when/time-suggestions.tsx').then((module) => ({ default: module.TimeSuggestions })),
);

type FormState = ReturnType<typeof useComposeForm>;

interface PreviewToggleProps {
  readonly on: boolean;
  readonly className: string;
  onToggle(): void;
}

function PreviewToggle({ on, className, onToggle }: PreviewToggleProps) {
  return (
    <Button
      type="button"
      variant={on ? 'default' : 'secondary'}
      aria-pressed={on}
      onClick={onToggle}
      className={className}
    >
      <Icon>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
        <circle cx="12" cy="12" r="2.75" />
      </Icon>
      {m.compose_preview_title()}
    </Button>
  );
}

interface SubmitRowProps {
  readonly label: string;
  readonly disabled: boolean;
  readonly describedBy: string | undefined;
  readonly onRequest: (() => void) | undefined;
  readonly waiting: boolean;
}

function SubmitRow({ label, disabled, describedBy, onRequest, waiting }: SubmitRowProps) {
  return (
    <div className="flex flex-wrap gap-2 max-md:w-full md:justify-end">
      {onRequest === undefined ? null : (
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          aria-describedby={describedBy}
          onClick={onRequest}
          className="max-md:flex-1"
        >
          {m.compose_request_approval()}
        </Button>
      )}
      <Button
        type="submit"
        disabled={disabled || waiting}
        aria-describedby={describedBy}
        className="max-md:flex-1 md:min-w-32"
      >
        {label}
      </Button>
    </div>
  );
}

function channelName({ post, channels }: OpenedCompose, accountId: string): string {
  const displayName = channels.find((channel) => channel.id === accountId)?.displayName;
  if (displayName !== undefined) return displayName;
  const destination = post.destinations.find((d) => d.accountId === accountId);
  return destination === undefined ? accountId : providerUi(destination.provider).name();
}

interface WhenSectionProps {
  readonly workspaceId: string;
  readonly form: FormState;
  readonly role: string;
  readonly opened: OpenedCompose | undefined;
  readonly onReload: (() => void) | undefined;
  readonly fieldId: string;
  readonly open: boolean;
}

function WhenSection(props: WhenSectionProps) {
  const { workspaceId, form, role, opened, onReload, fieldId, open } = props;
  const { when, pending, approval, queue, repeat } = form;
  const dateId = useId();
  const timeId = useId();
  return (
    <div
      id={fieldId}
      className="-m-1 flex max-h-[34svh] min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-1 md:max-h-[45svh]"
    >
      <WhenFieldset
        bar
        className={cn(!open && 'max-md:hidden')}
        when={when}
        dateId={dateId}
        timeId={timeId}
        pending={pending}
        note={approval.requesting ? approval.note : undefined}
        queue={approval.request ? undefined : queue}
        repeat={REPEAT_ROLES.has(role) && opened === undefined ? repeat : undefined}
        suggestions={
          ANALYTICS_ROLES.has(role) ? (
            <Suspense fallback={null}>
              <TimeSuggestions
                workspaceId={workspaceId}
                channels={form.list.filter((channel) => form.selected.has(channel.id))}
                when={when}
                pending={pending}
              />
            </Suspense>
          ) : null
        }
        extraMode={
          <ModeOption
            value="draft"
            label={composeText.compose_keep_draft()}
            when={when}
            disabled={pending}
          />
        }
      />
      {opened === undefined ? null : (
        <>
          <StandingNotice
            workspaceId={workspaceId}
            covered={coveredBy(opened.post.destinations)}
            channelName={(accountId) => channelName(opened, accountId)}
            onRevoked={form.dirty ? undefined : onReload}
          />
          <EditNotes form={opened} mode={when.mode} selected={form.selected} />
        </>
      )}
    </div>
  );
}

function NowDraft() {
  return (
    <p role="status" className="text-sm">
      {composeText.compose_error_now_draft()}
    </p>
  );
}

function Problems({
  form: { formError, failure, list, pending, risk, nowDraft },
  onReload,
}: Pick<WhenSectionProps, 'form' | 'onReload'>) {
  const draft = nowDraft ? <NowDraft /> : null;
  if (formError === null && risk !== null) {
    return (
      <>
        {draft}
        <DuplicateConfirm pending={pending} {...risk} />
      </>
    );
  }
  if (formError === null && failure === null) return draft;
  return (
    <div className="flex max-h-40 shrink-0 flex-col gap-2 overflow-y-auto">
      {formError === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {formError}
        </p>
      )}
      {failure === null ? draft : <Failure error={failure} channels={list} onReload={onReload} />}
    </div>
  );
}

interface ComposeBarProps {
  readonly workspaceId: string;
  readonly form: FormState;
  readonly role: string;
  readonly opened: OpenedCompose | undefined;
  readonly limitsId: string;
  readonly onReload: (() => void) | undefined;
  readonly preview: { readonly on: boolean; toggle(): void };
  onShowConsent(): void;
}

function PhoneWhen({
  open,
  controls,
  onToggle,
  children,
}: {
  readonly open: boolean;
  readonly controls: string;
  readonly children: ReactNode;
  onToggle(): void;
}) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
      className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-sm text-left text-muted-foreground text-sm focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="min-w-0">{children}</span>
      <Icon className={cn('size-4 transition-transform', open && 'rotate-180')}>
        <path d="m6 15 6-6 6 6" />
      </Icon>
    </button>
  );
}

export function ComposeBar(props: ComposeBarProps) {
  const { workspaceId, form, role, opened, limitsId, onReload, preview, onShowConsent } = props;
  const { formError, failure, when, pending, approval, blocked, requestInstead, consent } = form;
  const [picking, setPicking] = useState(false);
  const fieldId = useId();
  const consentId = useId();
  const open = picking || formError !== null || failure !== null;
  const summary = { when, requesting: approval.requesting, freq: form.repeat.state.freq };
  const describedBy = blocked ? limitsId : consent.ready ? undefined : consentId;
  return (
    <div className="sticky bottom-(--compose-bar-bottom,0px) z-10 flex flex-col gap-3 border-t bg-background px-4.5 py-3.5 md:px-6">
      <Problems form={form} onReload={onReload} />
      <div className="flex items-center gap-3 md:hidden">
        <PhoneWhen open={open} controls={fieldId} onToggle={() => setPicking(!open)}>
          <WhenSummary {...summary} />
        </PhoneWhen>
        <PreviewToggle on={preview.on} onToggle={preview.toggle} className="" />
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-6">
        <WhenSection
          workspaceId={workspaceId}
          form={form}
          role={role}
          opened={opened}
          onReload={onReload}
          fieldId={fieldId}
          open={open}
        />
        <div className="flex shrink-0 flex-col gap-3 md:items-end md:max-lg:max-w-72">
          <ConsentStatus id={consentId} consent={consent} onShow={onShowConsent} />
          <div className="flex items-center gap-3">
            <p className="hidden text-right text-muted-foreground text-sm xl:block">
              <WhenSummary {...summary} stacked />
            </p>
            <PreviewToggle
              on={preview.on}
              onToggle={preview.toggle}
              className="hidden md:inline-flex lg:hidden"
            />
            <SubmitRow
              label={submitLabel(when.mode, pending, approval.requesting)}
              disabled={pending || blocked || form.tags.creating}
              describedBy={describedBy}
              onRequest={approval.offer ? requestInstead : undefined}
              waiting={!consent.ready}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
