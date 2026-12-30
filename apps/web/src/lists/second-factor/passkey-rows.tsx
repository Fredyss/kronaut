import { Button, Input, Label, SettingsRow, toast } from '@kronaut/ui';
import { useId, useState } from 'react';
import { errorCode } from '../../base/api/errors.ts';
import type { Me } from '../../base/api/me.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../i18n/account.ts';
import { usePasskeyPlace } from './choose-step.tsx';
import type { Codes, OnChanged } from './factor-change.ts';
import { Panel, SetUpLinkTo } from './panel.tsx';
import {
  type Passkey,
  usePasskeys,
  useRemovePasskey,
  useRenamePasskey,
} from './passkey-requests.ts';
import { PASSKEY_NAME_MAX } from './passkey-step.tsx';
import { ProofForm } from './proof-form.tsx';
import { proofProblem } from './requests.ts';
import { AfterRemoval, whatIsLeft } from './what-is-left.tsx';

type Factor = Me['secondFactor'];

interface FormProps {
  readonly passkey: Passkey;
  onClose(): void;
}

function RenameForm({ passkey, onClose }: FormProps) {
  const [name, setName] = useState(passkey.name);
  const rename = useRenamePasskey(passkey.id, () => {
    toast(m.passkey_renamed());
    onClose();
  });
  const id = useId();
  return (
    <ProofForm
      submitLabel={m.passkey_rename()}
      pending={rename.isPending}
      problem={proofProblem(rename.error)}
      blocked={name.trim() === ''}
      onSubmit={(proof) => rename.mutate({ ...proof, name })}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>{m.passkey_name()}</Label>
        <Input
          id={id}
          required
          maxLength={PASSKEY_NAME_MAX}
          value={name}
          aria-describedby={`${id}-hint`}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        <p id={`${id}-hint`} className="text-muted-foreground text-sm">
          {m.passkey_rename_body()}
        </p>
      </div>
    </ProofForm>
  );
}

interface RemoveFormProps extends FormProps, OnChanged<Codes> {
  readonly left: Factor['state'];
}

function RemoveForm({ passkey, left, onCodes, onLost, onClose }: RemoveFormProps) {
  const remove = useRemovePasskey(passkey.id, {
    onCodes: (codes) => {
      toast(m.passkey_removed());
      onClose();
      onCodes(codes);
    },
    onLost,
  });
  return (
    <ProofForm
      submitLabel={m.passkey_remove()}
      tone="destructive"
      pending={remove.isPending}
      problem={proofProblem(remove.error)}
      onSubmit={(proof) => remove.mutate(proof)}
      onCancel={onClose}
    >
      <p className="font-medium text-sm">{passkey.name}</p>
      <AfterRemoval left={left} none={m.passkey_remove_last()} other={m.passkey_remove_other()} />
    </ProofForm>
  );
}

function useDescription({ state, createdAt, lastUsedAt, synced }: Passkey): string {
  const format = useFormat(null);
  if (state === 'other_host') return m.passkey_stale();
  return [
    m.passkey_made({ date: format(createdAt) }),
    ...(lastUsedAt === null ? [] : [m.passkey_used({ date: format(lastUsedAt) })]),
    synced ? m.passkey_synced() : m.passkey_one_device(),
  ].join(' · ');
}

interface RowProps extends OnChanged<Codes> {
  readonly passkey: Passkey;
  readonly factor: Factor;
}

function PasskeyRow({ passkey, factor, ...changed }: RowProps) {
  const [open, setOpen] = useState<'rename' | 'remove' | null>(null);
  const description = useDescription(passkey);
  const close = () => setOpen(null);
  const { counting, stale } = factor.passkeys;
  const left = whatIsLeft(
    factor.totp,
    passkey.state === 'counts' ? { counting: counting - 1, stale } : { counting, stale: stale - 1 },
  );
  const mustStay = factor.needed && left !== 'working';
  if (open === 'rename') {
    return (
      <Panel>
        <RenameForm passkey={passkey} onClose={close} />
      </Panel>
    );
  }
  if (open === 'remove') {
    return (
      <Panel>
        {mustStay ? (
          <div className="flex max-w-sm flex-col items-start gap-4">
            <p className="text-sm">{m.passkey_keep()}</p>
            <Button type="button" size="sm" variant="ghost" onClick={close}>
              {m.factor_later()}
            </Button>
          </div>
        ) : (
          <RemoveForm passkey={passkey} left={left} {...changed} onClose={close} />
        )}
      </Panel>
    );
  }
  return (
    <SettingsRow label={passkey.name} description={description}>
      <div className="flex flex-wrap justify-end gap-2">
        {passkey.state === 'counts' ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label={m.passkey_rename_one({ name: passkey.name })}
            onClick={() => setOpen('rename')}
          >
            {m.passkey_rename()}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={m.passkey_remove_one({ name: passkey.name })}
          onClick={() => setOpen('remove')}
        >
          {m.passkey_remove()}
        </Button>
      </div>
    </SettingsRow>
  );
}

export function PasskeyRows({ factor, ...changed }: Omit<RowProps, 'passkey'>) {
  const { data, error } = usePasskeys();
  const { why, isChecking } = usePasskeyPlace();
  const none = factor.passkeys.counting + factor.passkeys.stale === 0;
  const failed = error === null || data !== undefined ? null : apiErrorMessage(errorCode(error));
  const description = failed ?? why ?? (none ? m.passkey_none() : undefined);
  return (
    <>
      <SettingsRow label={m.passkey_list()} {...(description === undefined ? {} : { description })}>
        {why === null && !isChecking ? <SetUpLinkTo add="passkey" label={m.passkey_add()} /> : null}
      </SettingsRow>
      {data?.items.map((passkey) => (
        <PasskeyRow key={passkey.id} passkey={passkey} factor={factor} {...changed} />
      ))}
    </>
  );
}
