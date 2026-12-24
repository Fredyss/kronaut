import { Label, Select, TextField } from '@kronaut/ui';
import { useId } from 'react';
import { m } from '../../base/locale/i18n.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import type { ReviewerApprovals } from '../../records/approval-policy/queries.ts';
import {
  type LinkLanguage,
  NAME_MAX,
  type ShareDraft,
  type ShareField,
  type ShareProblem,
} from './share-form.ts';

const LANGUAGES: readonly { readonly id: LinkLanguage; label(): string }[] = [
  { id: 'en', label: () => m.locale_en() },
  { id: 'sk', label: () => m.locale_sk() },
  { id: 'cs', label: () => m.locale_cs() },
];

export type FieldErrors = Partial<Record<ShareField | 'decide', string>>;

export function problemText(problem: ShareProblem): string {
  switch (problem) {
    case 'email_missing':
      return calendarText.calendar_share_email_missing();
    case 'email_invalid':
      return calendarText.calendar_share_email_invalid();
    case 'expiry_range':
      return calendarText.calendar_share_expiry_range();
  }
}

interface CheckProps {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly notice?: string | undefined;
  readonly error?: string | undefined;
  readonly checked: boolean;
  onChange(checked: boolean): void;
}

function Check({ label, hint, notice, error, checked, onChange }: CheckProps) {
  const id = useId();
  const hintId = useId();
  const noticeId = useId();
  const errorId = useId();
  const describedBy = [
    hint === undefined ? null : hintId,
    notice === undefined ? null : noticeId,
    error === undefined ? null : errorId,
  ]
    .filter((part) => part !== null)
    .join(' ');
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="checkbox"
          className="size-4"
          checked={checked}
          aria-describedby={describedBy === '' ? undefined : describedBy}
          aria-invalid={error === undefined ? undefined : true}
          onChange={(event) => onChange(event.currentTarget.checked)}
        />
        <label htmlFor={id} className="text-sm">
          {label}
        </label>
      </div>
      {hint === undefined ? null : (
        <p id={hintId} className="ps-7 text-muted-foreground text-sm">
          {hint}
        </p>
      )}
      {notice === undefined ? null : (
        <p id={noticeId} className="ps-7 text-sm">
          {notice}
        </p>
      )}
      {error === undefined ? null : (
        <p id={errorId} className="ps-7 text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  );
}

const DECIDE_NOTICES: Readonly<Record<ReviewerApprovals, (() => string) | null>> = {
  everywhere: null,
  somewhere: () => calendarText.calendar_share_decide_some(),
  nowhere: () => calendarText.calendar_share_decide_off(),
};

interface ShareFieldsProps {
  readonly approvals: ReviewerApprovals | undefined;
  readonly draft: ShareDraft;
  readonly errors: FieldErrors;
  readonly bounds: { readonly min: string; readonly max: string };
  onChange(change: Partial<ShareDraft>): void;
}

export function ShareFields({ approvals, draft, errors, bounds, onChange }: ShareFieldsProps) {
  const languageId = useId();
  return (
    <>
      <TextField
        label={calendarText.calendar_share_email()}
        hint={calendarText.calendar_share_email_hint()}
        type="email"
        autoComplete="off"
        value={draft.email}
        error={errors.email}
        onValueChange={(email) => onChange({ email })}
      />
      <TextField
        label={calendarText.calendar_share_name()}
        autoComplete="off"
        maxLength={NAME_MAX}
        value={draft.name}
        onValueChange={(name) => onChange({ name })}
      />
      <Check
        label={calendarText.calendar_share_comment()}
        checked={draft.canComment}
        onChange={(canComment) => onChange({ canComment })}
      />
      <Check
        label={calendarText.calendar_share_decide()}
        hint={calendarText.calendar_share_decide_hint()}
        notice={approvals === undefined ? undefined : DECIDE_NOTICES[approvals]?.()}
        error={errors.decide}
        checked={draft.canDecide}
        onChange={(canDecide) => onChange({ canDecide })}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={languageId}>{calendarText.calendar_share_language()}</Label>
        <Select
          id={languageId}
          className="self-start"
          value={draft.language}
          onChange={(event) => onChange({ language: event.currentTarget.value as LinkLanguage })}
        >
          {LANGUAGES.map((language) => (
            <option key={language.id} value={language.id}>
              {language.label()}
            </option>
          ))}
        </Select>
      </div>
      <TextField
        label={calendarText.calendar_share_expiry()}
        hint={calendarText.calendar_share_expiry_hint()}
        type="date"
        min={bounds.min}
        max={bounds.max}
        value={draft.expiresOn}
        error={errors.expiry}
        onValueChange={(expiresOn) => onChange({ expiresOn })}
      />
    </>
  );
}
