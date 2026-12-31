import { Button, ConfirmDelete } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { meQuery } from '../../base/api/me.ts';
import { useLocale } from '../../base/locale/context.ts';
import { useFormat } from '../../base/locale/format.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
import type { Channel } from '../../records/channels/queries.ts';
import type { StandingApproval } from '../../records/standing-approvals/queries.ts';
import { ConfirmPaused } from './paused/confirm-button.tsx';
import { type ApiKey, DEFAULT_RATE_LIMIT } from './queries.ts';
import { reachText } from './reach.ts';
import { scopeLabel } from './scopes.ts';
import { createdBy } from './sponsor.ts';
import { GrantStandingDialog } from './standing/grant-dialog.tsx';
import { KeyStandingApprovals } from './standing/key-standing.tsx';
import { useRevokeApiKey } from './writes.ts';

const STATUS: Readonly<Record<ApiKey['status'], () => string>> = {
  active: () => integrationsText.integrations_api_keys_status_active(),
  paused: () => integrationsText.integrations_api_keys_status_paused(),
  expired: () => integrationsText.integrations_api_keys_status_expired(),
  revoked: () => integrationsText.integrations_api_keys_status_revoked(),
};

function joined(parts: readonly string[]): string {
  return parts.reduce((list, part) => integrationsText.integrations_detail_join({ list, part }));
}

function rateText(key: ApiKey): string {
  return key.rateLimitPerMinute === null
    ? integrationsText.integrations_api_keys_rate_default({ count: DEFAULT_RATE_LIMIT })
    : integrationsText.integrations_api_keys_rate({ count: key.rateLimitPerMinute });
}

function useTimes(key: ApiKey): string[] {
  const when = useFormat(null);
  const expiry =
    key.expiresAt === null
      ? integrationsText.integrations_api_keys_never_expires()
      : key.status === 'expired'
        ? integrationsText.integrations_api_keys_expired_at({ time: when(key.expiresAt) })
        : integrationsText.integrations_api_keys_expires({ time: when(key.expiresAt) });
  const revoked =
    key.revokedAt === null
      ? null
      : integrationsText.integrations_api_keys_revoked_at({ time: when(key.revokedAt) });
  return [
    revoked ?? expiry,
    integrationsText.integrations_api_keys_created_at({ time: when(key.createdAt) }),
  ];
}

function Details({ apiKey }: { readonly apiKey: ApiKey }) {
  const { locale } = useLocale();
  const list = new Intl.ListFormat(locale);
  const client = useApiClient();
  const userId = useQuery(meQuery(client)).data?.user.id;
  const times = [...useTimes(apiKey), createdBy(apiKey, userId)];
  return (
    <div className="wrap-break-word flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm">
      <span className="flex flex-wrap items-baseline gap-2">
        <span className="truncate font-medium">{apiKey.name}</span>
        <span className="text-muted-foreground">{STATUS[apiKey.status]()}</span>
      </span>
      <span className="text-muted-foreground">{list.format(apiKey.scopes.map(scopeLabel))}</span>
      <span className="text-muted-foreground">
        {joined(
          [
            reachText(apiKey, list),
            rateText(apiKey),
            apiKey.tokenPrefix === null
              ? null
              : integrationsText.integrations_api_keys_prefix({ prefix: apiKey.tokenPrefix }),
          ].filter((part) => part !== null),
        )}
      </span>
      <span className="text-muted-foreground">{joined(times)}</span>
      {apiKey.status === 'paused' ? (
        <span>{integrationsText.integrations_paused_key()}</span>
      ) : null}
    </div>
  );
}

interface KeyRowProps {
  readonly workspaceId: string;
  readonly apiKey: ApiKey;
  readonly approvals: readonly StandingApproval[];
  readonly channels: readonly Channel[];
}

function GrantButton({ workspaceId, apiKey }: Pick<KeyRowProps, 'workspaceId' | 'apiKey'>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        {integrationsText.integrations_standing_grant()}
      </Button>
      {open ? (
        <GrantStandingDialog
          workspaceId={workspaceId}
          apiKey={apiKey}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

export function KeyRow({ workspaceId, apiKey, approvals, channels }: KeyRowProps) {
  const revoke = useRevokeApiKey(workspaceId, apiKey.id);
  const [asking, setAsking] = useState(false);
  const live = apiKey.status === 'active';
  return (
    <li
      className={`flex flex-wrap items-center gap-3 px-6 py-3 ${live || apiKey.status === 'paused' ? '' : 'text-muted-foreground opacity-70'}`}
    >
      <Details apiKey={apiKey} />
      {live && apiKey.scopes.includes('posts:schedule') ? (
        <GrantButton workspaceId={workspaceId} apiKey={apiKey} />
      ) : null}
      {apiKey.status === 'paused' ? (
        <ConfirmPaused
          workspaceId={workspaceId}
          item={{ kind: 'key', id: apiKey.id }}
          name={apiKey.name}
        />
      ) : null}
      {apiKey.status === 'revoked' ? null : (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label={integrationsText.integrations_api_keys_revoke_named({ name: apiKey.name })}
          onClick={() => setAsking(true)}
        >
          {integrationsText.integrations_api_keys_revoke()}
        </Button>
      )}
      {asking ? (
        <ConfirmDelete
          title={integrationsText.integrations_api_keys_revoke_title()}
          body={integrationsText.integrations_api_keys_revoke_body()}
          keepLabel={integrationsText.integrations_api_keys_keep()}
          confirmLabel={integrationsText.integrations_api_keys_revoke()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => revoke.mutate(undefined, { onSettled: () => setAsking(false) })}
        />
      ) : null}
      <KeyStandingApprovals
        workspaceId={workspaceId}
        grantId={apiKey.id}
        approvals={approvals}
        channels={channels}
      />
    </li>
  );
}
