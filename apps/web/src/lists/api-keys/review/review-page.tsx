import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@kronaut/ui';
import { useQuery } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useApiClient } from '../../../base/api/client.ts';
import { errorCode, isUnauthenticated } from '../../../base/api/errors.ts';
import { apiErrorMessage } from '../../../base/locale/api-errors.ts';
import { LoadState } from '../../../base/ui/load-state.tsx';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { safeNext } from '../../../records/auth/next.ts';
import { type Sponsored, sponsoredQuery, useConfirmReview } from './requests.ts';
import { SponsoredRow } from './sponsored-row.tsx';

const route = getRouteApi('/signed-in/access-review');

function problemOf(error: unknown): string | null {
  if (error === null || isUnauthenticated(error)) return null;
  const code = errorCode(error);
  return code === 'conflict' ? integrationsText.integrations_review_new() : apiErrorMessage(code);
}

function Review({ items }: { readonly items: readonly Sponsored[] }) {
  const { next } = route.useSearch();
  const navigate = useNavigate();
  const confirm = useConfirmReview(() => navigate({ href: safeNext(next), replace: true }));
  const problem = confirm.data?.again
    ? integrationsText.integrations_review_new()
    : problemOf(confirm.error);
  return (
    <div className="flex flex-col gap-4">
      {problem === null ? null : (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      )}
      {items.length === 0 ? (
        <p className="text-sm">{integrationsText.integrations_review_empty()}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {items.map((item) => (
            <SponsoredRow key={item.id} item={item} />
          ))}
        </ul>
      )}
      <Button
        type="button"
        disabled={confirm.isPending}
        onClick={() => confirm.mutate(items.map(({ id }) => id))}
      >
        {items.length === 0
          ? integrationsText.integrations_review_continue()
          : integrationsText.integrations_review_mine()}
      </Button>
    </div>
  );
}

export function AccessReviewPage() {
  const client = useApiClient();
  const items = useQuery(sponsoredQuery(client));
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>
            <h1>{integrationsText.integrations_review_title()}</h1>
          </CardTitle>
          <CardDescription>{integrationsText.integrations_review_body()}</CardDescription>
        </CardHeader>
        <CardContent>
          {items.data === undefined ? (
            <LoadState failed={items.isError} />
          ) : (
            <Review items={items.data} />
          )}
        </CardContent>
      </Card>
    </main>
  );
}
