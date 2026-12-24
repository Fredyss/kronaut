import { Button, ConfirmDelete, SettingsCard } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormat } from '../../base/locale/format.ts';
import { LoadState } from '../../base/ui/load-state.tsx';
import { m as integrationsText } from '../../i18n/integrations.ts';
import { channelsQuery } from '../../records/channels/queries.ts';
import { standingApprovalsQuery } from '../../records/standing-approvals/queries.ts';
import { type ConnectedAgent, connectedAgentsQuery, useRevokeAgent } from './connected.ts';
import { ConfirmButton } from './paused/confirm-button.tsx';
import { pausedFirst } from './paused/order.ts';
import { reachText } from './reach.ts';
import { scopeLabel } from './scopes.ts';
import { KeyStandingApprovals } from './standing/key-standing.tsx';

function sponsorText(agent: ConnectedAgent, userId: string | undefined): string {
  if (agent.sponsorId === userId) return integrationsText.integrations_connected_by_you();
  return agent.sponsorName === null
    ? integrationsText.integrations_connected_by_member()
    : integrationsText.integrations_connected_by({ name: agent.sponsorName });
}

function AgentDetails({ agent }: { readonly agent: ConnectedAgent }) {
  const client = useApiClient();
  const userId = useQuery(meQuery(client)).data?.user.id;
  const { locale } = useLocale();
  const list = new Intl.ListFormat(locale);
  const when = useFormat(null);
  const times = [
    integrationsText.integrations_connected_since({ time: when(agent.connectedAt) }),
    ...(agent.lastUsedAt === null
      ? []
      : [integrationsText.integrations_connected_last_used({ time: when(agent.lastUsedAt) })]),
  ];
  const details = [sponsorText(agent, userId), reachText(agent, list)];
  const join = (parts: string[]) =>
    parts.reduce((joined, part) =>
      integrationsText.integrations_detail_join({ list: joined, part }),
    );
  return (
    <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm">
      <span className="flex flex-wrap items-baseline gap-2">
        <span className="truncate font-medium">{agent.clientName}</span>
        {agent.paused ? (
          <span className="text-muted-foreground">
            {integrationsText.integrations_api_keys_status_paused()}
          </span>
        ) : null}
      </span>
      <span className="text-muted-foreground">{list.format(agent.scopes.map(scopeLabel))}</span>
      <span className="text-muted-foreground">{join(details)}</span>
      <span className="text-muted-foreground">{join(times)}</span>
      {agent.paused ? <span>{integrationsText.integrations_paused_agent()}</span> : null}
    </div>
  );
}

function AgentRow({
  workspaceId,
  agent,
}: {
  readonly workspaceId: string;
  readonly agent: ConnectedAgent;
}) {
  const client = useApiClient();
  const approvals = useQuery(standingApprovalsQuery(client, workspaceId)).data ?? [];
  const channels = useQuery(channelsQuery(client, workspaceId)).data ?? [];
  const revoke = useRevokeAgent(workspaceId, agent.id);
  const [asking, setAsking] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-3 px-6 py-3">
      <AgentDetails agent={agent} />
      {agent.paused ? (
        <ConfirmButton
          workspaceId={workspaceId}
          item={{ kind: 'agent', id: agent.id }}
          name={agent.clientName}
        />
      ) : null}
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={integrationsText.integrations_connected_revoke_named({
          name: agent.clientName,
        })}
        onClick={() => setAsking(true)}
      >
        {integrationsText.integrations_api_keys_revoke()}
      </Button>
      {asking ? (
        <ConfirmDelete
          title={integrationsText.integrations_connected_revoke_title()}
          body={integrationsText.integrations_connected_revoke_body()}
          keepLabel={integrationsText.integrations_api_keys_keep()}
          confirmLabel={integrationsText.integrations_api_keys_revoke()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => revoke.mutate(undefined, { onSettled: () => setAsking(false) })}
        />
      ) : null}
      <KeyStandingApprovals
        workspaceId={workspaceId}
        grantId={agent.id}
        approvals={approvals}
        channels={channels}
      />
    </li>
  );
}

export function ConnectedAgents({ workspaceId }: { readonly workspaceId: string }) {
  const client = useApiClient();
  const agents = useQuery(connectedAgentsQuery(client, workspaceId));
  return (
    <SettingsCard title={integrationsText.integrations_connected_title()}>
      <p className="px-6 py-3 text-muted-foreground text-sm">
        {integrationsText.integrations_connected_intro()}
      </p>
      {agents.data === undefined ? (
        <div className="px-6 py-3">
          <LoadState failed={agents.isError} />
        </div>
      ) : agents.data.length === 0 ? (
        <p className="px-6 py-3 text-muted-foreground text-sm">
          {integrationsText.integrations_connected_empty()}
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {pausedFirst(agents.data, ({ paused }) => paused).map((agent) => (
            <AgentRow key={agent.id} workspaceId={workspaceId} agent={agent} />
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
