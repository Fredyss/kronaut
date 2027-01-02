import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { type ReactNode, useEffect, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { ConsentForm } from './consent-form.tsx';
import { leaveTo } from './leave.ts';
import { type ConsentRequest, consentRequestQuery, type Problem, problemOf } from './requests.ts';
import { type AuthorizeRequest, authorizeRequest } from './search.ts';

const route = getRouteApi('/signed-in/agent-auth/authorize');

const PROBLEM_TEXT: Readonly<Record<Problem, () => string>> = {
  unknown_client: () => integrationsText.integrations_consent_error_unknown_client(),
  client_document: () => integrationsText.integrations_consent_error_client_document(),
  redirect: () => integrationsText.integrations_consent_error_redirect(),
  resource: () => integrationsText.integrations_consent_error_resource(),
  missing: () => integrationsText.integrations_consent_error_missing(),
  forbidden: () => integrationsText.integrations_consent_error_forbidden(),
  failed: () => integrationsText.integrations_consent_error_failed(),
};

function ConsentLayout({ children }: { readonly children: ReactNode }) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6">
      <div className="w-full max-w-lg">{children}</div>
    </main>
  );
}

function ConsentError({ problem }: { readonly problem: Problem }) {
  return (
    <ConsentLayout>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>{integrationsText.integrations_consent_error_title()}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p role="alert" className="text-sm">
            {PROBLEM_TEXT[problem]()}
          </p>
          <Link to="/" className="text-sm underline underline-offset-4">
            {integrationsText.integrations_consent_home()}
          </Link>
        </CardContent>
      </Card>
    </ConsentLayout>
  );
}

function Leaving({ url }: { readonly url: string }) {
  useEffect(() => leaveTo(url), [url]);
  return (
    <ConsentLayout>
      <p role="status" className="text-center text-muted-foreground text-sm">
        {integrationsText.integrations_consent_leaving()}
      </p>
    </ConsentLayout>
  );
}

function ClientFacts({ described }: { readonly described: ConsentRequest }) {
  const { client, redirectHost, loopback } = described;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p className={client.verifiedHost === null ? 'text-amber-700 dark:text-amber-400' : ''}>
        {client.verifiedHost === null
          ? integrationsText.integrations_consent_unverified()
          : integrationsText.integrations_consent_verified({ host: client.verifiedHost })}
      </p>
      <p className="text-muted-foreground">
        {integrationsText.integrations_consent_redirect({ host: redirectHost })}
      </p>
      {loopback ? (
        <p role="note" className="rounded-md border border-amber-500 px-3 py-2">
          {integrationsText.integrations_consent_loopback({ host: redirectHost })}
        </p>
      ) : null}
    </div>
  );
}

function Consent({ request }: { readonly request: AuthorizeRequest }) {
  const client = useApiClient();
  const described = useQuery(consentRequestQuery(client, request));
  const [problem, setProblem] = useState<Problem | null>(null);
  if (problem !== null) return <ConsentError problem={problem} />;
  if (described.isError) return <ConsentError problem={problemOf(described.error) ?? 'failed'} />;
  const data = described.data;
  if (data === undefined) {
    return (
      <ConsentLayout>
        <LoadState failed={false} />
      </ConsentLayout>
    );
  }
  if (data.errorUrl !== null) return <Leaving url={data.errorUrl} />;
  const names = { client: data.client.name, workspace: data.workspace.name };
  return (
    <ConsentLayout>
      <Card>
        <CardHeader className="wrap-anywhere">
          <CardTitle>
            <h1>{integrationsText.integrations_consent_title(names)}</h1>
          </CardTitle>
          <CardDescription>{integrationsText.integrations_consent_intro(names)}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <ClientFacts described={data} />
          <ConsentForm request={request} described={data} onProblem={setProblem} />
        </CardContent>
      </Card>
    </ConsentLayout>
  );
}

export function AgentConsentPage() {
  const request = authorizeRequest(route.useSearch());
  if (request === null) return <ConsentError problem="missing" />;
  return <Consent request={request} />;
}
