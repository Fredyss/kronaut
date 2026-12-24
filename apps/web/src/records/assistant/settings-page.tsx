import { Button, SettingsCard, SettingsPage } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { type RefObject, useEffect, useRef } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { isManager, meQuery } from '../../base/api/me.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m } from '../../base/locale/i18n.ts';
import { m as settingsText } from '../../i18n/settings.ts';
import { COMPANY_NAME, COMPANY_RETENTION, describesList, KIND_LABELS } from './kinds.ts';
import { type AssistantStatus, assistantQuery } from './queries.ts';
import { useSwitchAssistant } from './writes.ts';

interface StatusProps {
  readonly status: AssistantStatus;
}

type Line = RefObject<HTMLParagraphElement | null>;

interface StatusLineProps extends StatusProps {
  readonly mayConfirm: boolean;
  readonly line: Line;
}

function StatusLine({ status, mayConfirm, line }: StatusLineProps) {
  const format = useFormat(null);
  const when = status.enabledAt === null ? '' : format(status.enabledAt);
  const text = () => {
    if (!status.configured) return settingsText.settings_assistant_not_configured();
    if (status.on) return settingsText.settings_assistant_on_since({ when });
    return status.enabledAt !== null && mayConfirm && describesList(status)
      ? settingsText.settings_assistant_changed({ when })
      : settingsText.settings_assistant_off();
  };
  return (
    <p ref={line} role="status" tabIndex={-1} className="text-sm outline-none">
      {text()}
    </p>
  );
}

function Outdated() {
  return (
    <div className="flex flex-col items-start gap-3 rounded-md border p-4">
      <p role="alert" className="text-sm">
        {settingsText.settings_assistant_outdated()}
      </p>
      <Button type="button" variant="outline" onClick={() => window.location.reload()}>
        {settingsText.settings_assistant_reload()}
      </Button>
    </div>
  );
}

function SentList({ status }: StatusProps) {
  return (
    <SettingsCard title={settingsText.settings_assistant_sent_title()}>
      <div className="flex flex-col gap-1 px-6 py-4 text-sm">
        <p className="font-medium">
          {settingsText.settings_assistant_sent_to()}: {COMPANY_NAME}
        </p>
        <p className="text-muted-foreground">{settingsText.settings_assistant_sent_intro()}</p>
      </div>
      <ul className="flex flex-col divide-y">
        {status.kinds.map((kind) => (
          <li key={kind} className="flex flex-col gap-0.5 px-6 py-3 text-sm">
            <span className="font-medium">{KIND_LABELS[kind].name()}</span>
            <span className="text-muted-foreground">{KIND_LABELS[kind].what()}</span>
          </li>
        ))}
      </ul>
    </SettingsCard>
  );
}

function GoodToKnow() {
  return (
    <SettingsCard title={settingsText.settings_assistant_know_title()}>
      <ul className="flex list-disc flex-col gap-2 py-4 pr-6 pl-10 text-sm">
        <li>{settingsText.settings_assistant_know_names()}</li>
        <li>
          {settingsText.settings_assistant_know_retention()}{' '}
          <a
            href={COMPANY_RETENTION}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            {settingsText.settings_assistant_know_retention_link()}
          </a>
        </li>
        <li>{settingsText.settings_assistant_know_cost()}</li>
        <li>{settingsText.settings_assistant_know_approval()}</li>
      </ul>
    </SettingsCard>
  );
}

// An opt-in that no longer counts can still be taken back, but confirming it again comes first.
function offeredSwitch(status: AssistantStatus): 'on' | 'off' | null {
  if (status.configured && !status.on && describesList(status)) return 'on';
  return status.enabledAt === null ? null : 'off';
}

interface SwitchProps extends StatusProps {
  readonly workspaceId: string;
  readonly line: Line;
}

function SwitchButton({ workspaceId, status, line }: SwitchProps) {
  const change = useSwitchAssistant(workspaceId);
  const offered = offeredSwitch(status);
  const pressed = useRef(false);
  useEffect(() => {
    const lostFocus = document.activeElement === document.body;
    if (offered === null && pressed.current && lostFocus) line.current?.focus();
    pressed.current = false;
  }, [offered, line]);
  if (offered === null) return null;
  const press = () => {
    if (change.isPending) return;
    pressed.current = true;
    change.mutate(offered === 'on');
  };
  // Not disabled while it saves: that would drop the keyboard's focus.
  return (
    <div>
      <Button
        type="button"
        variant={offered === 'on' ? 'default' : 'outline'}
        aria-disabled={change.isPending}
        onClick={press}
      >
        {offered === 'on'
          ? settingsText.settings_assistant_turn_on()
          : settingsText.settings_assistant_turn_off()}
      </Button>
    </div>
  );
}

function AssistantSettings({ workspaceId, role }: { workspaceId: string; role: string }) {
  const client = useApiClient();
  const status = useQuery(assistantQuery(client, workspaceId));
  const line = useRef<HTMLParagraphElement>(null);
  if (status.data === undefined) {
    return status.isError ? (
      <p role="alert" className="text-destructive text-sm">
        {m.error_generic()}
      </p>
    ) : (
      <p className="text-muted-foreground text-sm">{m.loading()}</p>
    );
  }
  return (
    <>
      <StatusLine status={status.data} mayConfirm={isManager(role)} line={line} />
      {describesList(status.data) ? (
        <>
          <SentList status={status.data} />
          <GoodToKnow />
        </>
      ) : (
        <Outdated />
      )}
      {isManager(role) ? (
        <SwitchButton workspaceId={workspaceId} status={status.data} line={line} />
      ) : (
        <p className="text-muted-foreground text-sm">{settingsText.settings_read_only()}</p>
      )}
    </>
  );
}

export function AssistantSettingsPage() {
  const client = useApiClient();
  const workspace = useQuery(meQuery(client)).data?.workspaces[0];
  return (
    <SettingsPage
      title={settingsText.settings_assistant_title()}
      intro={settingsText.settings_assistant_intro()}
    >
      {workspace === undefined ? null : (
        <AssistantSettings workspaceId={workspace.id} role={workspace.role} />
      )}
    </SettingsPage>
  );
}
