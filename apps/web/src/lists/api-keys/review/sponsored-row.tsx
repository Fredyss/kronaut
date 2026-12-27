import { Button, ConfirmDelete } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useFormat } from '../../../base/locale/format.ts';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { useRevokeAgent } from '../connected.ts';
import { useRevokeApiKey } from '../writes.ts';
import { SPONSORED_KEY, type Sponsored } from './requests.ts';

const TEXT = {
  api_key: {
    kind: () => integrationsText.integrations_api_keys_token_title(),
    named: (name: string) => integrationsText.integrations_api_keys_revoke_named({ name }),
    title: () => integrationsText.integrations_api_keys_revoke_title(),
    body: () => integrationsText.integrations_api_keys_revoke_body(),
    keep: () => integrationsText.integrations_api_keys_keep(),
    revoke: () => integrationsText.integrations_api_keys_revoke(),
  },
  oauth: {
    kind: () => integrationsText.integrations_review_kind_agent(),
    named: (name: string) => integrationsText.integrations_connected_revoke_named({ name }),
    title: () => integrationsText.integrations_connected_revoke_title(),
    body: () => integrationsText.integrations_connected_revoke_body(),
    keep: () => integrationsText.integrations_review_keep_agent(),
    revoke: () => integrationsText.integrations_review_revoke_agent(),
  },
} as const;

function RevokeButton({ item }: { readonly item: Sponsored }) {
  const queryClient = useQueryClient();
  const key = useRevokeApiKey(item.workspaceId, item.id);
  const agent = useRevokeAgent(item.workspaceId, item.id);
  const revoke = item.kind === 'oauth' ? agent : key;
  const text = TEXT[item.kind];
  const [asking, setAsking] = useState(false);
  const settled = () => {
    setAsking(false);
    void queryClient.invalidateQueries({ queryKey: SPONSORED_KEY });
  };
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={text.named(item.name)}
        onClick={() => setAsking(true)}
      >
        {text.revoke()}
      </Button>
      {asking ? (
        <ConfirmDelete
          title={text.title()}
          body={text.body()}
          keepLabel={text.keep()}
          confirmLabel={text.revoke()}
          pending={revoke.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() => revoke.mutate(undefined, { onSettled: settled })}
        />
      ) : null}
    </>
  );
}

function clientText(host: string | null): string {
  return host === null
    ? integrationsText.integrations_consent_unverified()
    : integrationsText.integrations_consent_verified({ host });
}

export function SponsoredRow({ item }: { readonly item: Sponsored }) {
  const when = useFormat(null);
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <span className="truncate font-medium">{item.name}</span>
        <span className="text-muted-foreground">
          {integrationsText.integrations_detail_join({
            list: TEXT[item.kind].kind(),
            part: item.workspaceName,
          })}
        </span>
        <span className="text-muted-foreground">
          {integrationsText.integrations_review_since({ time: when(item.createdAt) })}
        </span>
        {item.kind === 'oauth' ? <span>{clientText(item.verifiedHost)}</span> : null}
        {item.redirectHost === null ? null : (
          <span>{integrationsText.integrations_review_went_to({ host: item.redirectHost })}</span>
        )}
        {item.canRevoke ? null : <span>{integrationsText.integrations_review_ask()}</span>}
      </div>
      {item.canRevoke ? <RevokeButton item={item} /> : null}
    </li>
  );
}
