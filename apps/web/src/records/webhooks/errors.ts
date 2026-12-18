import { errorCode, errorDetails } from '../../base/api/errors.ts';
import type { Says } from '../../base/api/write-failure.ts';
import { apiErrorMessage } from '../../base/locale/api-errors.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';

export interface EndpointErrors {
  readonly url?: string;
  readonly form?: string;
}

export function endpointErrors(error: unknown): EndpointErrors {
  const details = errorDetails(error);
  if (details.some((detail) => detail.code === 'webhook_limit')) {
    return { form: integrationsText.integrations_webhooks_limit() };
  }
  const url = details.some((detail) => detail.path === 'body.url' && detail.code === 'url_invalid');
  const others = details.filter((detail) => detail.path !== 'body.url');
  if (url && others.length === 0)
    return { url: integrationsText.integrations_webhooks_url_invalid() };
  return {
    ...(url ? { url: integrationsText.integrations_webhooks_url_invalid() } : {}),
    form: apiErrorMessage(errorCode(error)),
  };
}

export const TEST_SAYS: Says = {
  codes: { rate_limited: () => integrationsText.integrations_webhooks_test_limit() },
  details: { endpoint_disabled: () => integrationsText.integrations_webhooks_test_disabled() },
};
