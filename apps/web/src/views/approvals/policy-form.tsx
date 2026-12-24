import { approvalsBrandPolicyUpdate, approvalsPolicyUpdate } from '@kronaut/sdk';
import { Button, Input, Select, SettingsCard, SettingsRow, toast } from '@kronaut/ui';
import { useState } from 'react';
import { errorCode } from '../../base/api/errors.ts';
import { useKeyedWrite } from '../../base/api/keyed-write.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m } from '../../base/locale/i18n.ts';
import { editing, Unconfirmed } from '../../base/ui/unconfirmed.tsx';
import { m as settingsText } from '../../i18n/settings.ts';
import { approvalPolicyKey, type PolicyValues } from '../../records/approval-policy/queries.ts';

const APPROVAL_COUNTS = [1, 2, 3, 4, 5] as const;
const TOLERANCE_MAX = 525_600;

function valuesOf(policy: PolicyValues): PolicyValues {
  const { mode, requiredApprovals, allowSelfApproval, allowReviewerLinks } = policy;
  const { rescheduleToleranceMin } = policy;
  return {
    mode,
    requiredApprovals,
    allowSelfApproval,
    allowReviewerLinks,
    rescheduleToleranceMin,
  };
}

interface PolicyTarget {
  readonly workspaceId: string;
  readonly brandId?: string | undefined;
  readonly version: number | undefined;
}

export function useSavePolicy({ workspaceId, brandId, version }: PolicyTarget) {
  const bodyOf = (values: PolicyValues) =>
    version === undefined ? values : { ...values, expectedVersion: version };
  const effects = {
    refresh: () => [approvalPolicyKey(workspaceId)],
    done: () => toast(settingsText.settings_saved()),
    report: 'inline',
  } as const;
  const workspace = useKeyedWrite(
    {
      kind: 'create',
      request: (values: PolicyValues) => ({ path: { workspaceId }, body: bodyOf(values) }),
      route: (client, keyed) => approvalsPolicyUpdate({ client, ...keyed }),
    },
    effects,
  );
  const brand = useKeyedWrite(
    {
      kind: 'create',
      request: (values: PolicyValues) => ({
        path: { workspaceId, brandId: brandId ?? '' },
        body: bodyOf(values),
      }),
      route: (client, keyed) => approvalsBrandPolicyUpdate({ client, ...keyed }),
    },
    effects,
  );
  return brandId === undefined ? workspace : brand;
}

function isConflict(error: unknown): boolean {
  return errorCode(error) === 'version_conflict';
}

type SavePolicy = ReturnType<typeof useSavePolicy>;

interface PolicyFormProps extends PolicyTarget {
  readonly title: string;
  readonly initial: PolicyValues;
  readonly editable: boolean;
}

interface CheckRowProps {
  readonly label: string;
  readonly description?: string;
  readonly checked: boolean;
  readonly disabled: boolean;
  onChange(checked: boolean): void;
}

function CheckRow({ checked, disabled, onChange, ...row }: CheckRowProps) {
  return (
    <SettingsRow {...row}>
      {(ids) => (
        <input
          {...ids}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.checked)}
          className="size-4 accent-primary"
        />
      )}
    </SettingsRow>
  );
}

function SaveFooter({ save, editable }: { readonly save: SavePolicy; readonly editable: boolean }) {
  const lost = save.failure?.class === 'ambiguous';
  const failed = save.error !== null && !isConflict(save.error) && !lost;
  if (!failed && !lost && !editable) return null;
  return (
    <>
      {failed ? (
        <p role="alert" className="text-destructive text-sm">
          {apiErrorMessage(errorCode(save.error))}
        </p>
      ) : null}
      <Unconfirmed write={save} />
      {editable ? (
        <div>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? settingsText.settings_saving() : m.settings_save()}
          </Button>
        </div>
      ) : null}
    </>
  );
}

export function PolicyForm({ title, initial, editable, ...target }: PolicyFormProps) {
  const [values, setValues] = useState(() => valuesOf(initial));
  const save = useSavePolicy(target);
  const disabled = !editable || save.isPending;
  const set = editing(save, (patch: Partial<PolicyValues>) =>
    setValues((current) => ({ ...current, ...patch })),
  );
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!editable || save.isPending) return;
        save.mutate(values, {
          onError: (error) => {
            if (isConflict(error)) toast(settingsText.settings_conflict());
          },
        });
      }}
    >
      <SettingsCard title={title} footer={<SaveFooter save={save} editable={editable} />}>
        <CheckRow
          label={settingsText.settings_approval_required()}
          checked={values.mode === 'required'}
          disabled={disabled}
          onChange={(on) => set({ mode: on ? 'required' : 'none' })}
        />
        <SettingsRow label={settingsText.settings_required_approvals()}>
          {(ids) => (
            <Select
              {...ids}
              value={values.requiredApprovals}
              disabled={disabled}
              onChange={(event) => set({ requiredApprovals: Number(event.currentTarget.value) })}
              className="h-9 w-24"
            >
              {APPROVAL_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </Select>
          )}
        </SettingsRow>
        <CheckRow
          label={settingsText.settings_allow_self()}
          checked={values.allowSelfApproval}
          disabled={disabled}
          onChange={(on) => set({ allowSelfApproval: on })}
        />
        <CheckRow
          label={settingsText.settings_allow_reviewers()}
          description={settingsText.settings_allow_reviewers_hint()}
          checked={values.allowReviewerLinks}
          disabled={disabled}
          onChange={(on) => set({ allowReviewerLinks: on })}
        />
        <SettingsRow label={settingsText.settings_tolerance()}>
          {(ids) => (
            <Input
              {...ids}
              type="number"
              min={0}
              max={TOLERANCE_MAX}
              step={1}
              value={values.rescheduleToleranceMin}
              disabled={disabled}
              onChange={(event) => {
                const minutes = Math.trunc(Number(event.currentTarget.value));
                set({
                  rescheduleToleranceMin: Math.min(Math.max(minutes || 0, 0), TOLERANCE_MAX),
                });
              }}
              className="w-32"
            />
          )}
        </SettingsRow>
      </SettingsCard>
    </form>
  );
}
