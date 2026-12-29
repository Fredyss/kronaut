import { detailCodes } from '../../base/api/errors.ts';
import { byPathAndCode, type FieldErrors, fieldErrors } from '../../base/api/field-errors.ts';
import type { Says } from '../../base/api/write-failure.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';

export type EndpointErrors = FieldErrors<'url'>;

const FIELD_ERRORS = byPathAndCode({
  'body.url:url_unchanged': ['url', () => integrationsText.integrations_webhooks_url_unchanged()],
  'body.url:url_invalid': ['url', () => integrationsText.integrations_webhooks_url_invalid()],
});

export function endpointErrors(error: unknown): EndpointErrors {
  if (detailCodes(error).includes('webhook_limit')) {
    return { form: integrationsText.integrations_webhooks_limit() };
  }
  return fieldErrors(error, FIELD_ERRORS);
}

export const TEST_SAYS: Says = {
  codes: { rate_limited: () => integrationsText.integrations_webhooks_test_limit() },
  details: {
    endpoint_disabled: () => integrationsText.integrations_webhooks_test_disabled(),
    endpoint_paused: () => integrationsText.integrations_webhooks_test_paused(),
  },
};
