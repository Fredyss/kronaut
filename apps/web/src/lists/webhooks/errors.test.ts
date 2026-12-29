import { ApiRequestError } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import { m } from '../../base/locale/i18n.ts';
import { m as integrationsText } from '../../i18n/integrations.ts';
import { endpointErrors } from './errors.ts';

function failed(code: string, ...details: [path: string, code: string][]) {
  const list = details.map(([path, detailCode]) => ({ path, code: detailCode }));
  return new ApiRequestError(422, { error: { code, message: '', details: list } });
}

describe('endpointErrors', () => {
  it('adds the form message when an unknown url detail comes with url_invalid', () => {
    const error = failed('unprocessable', ['body.url', 'url_invalid'], ['body.url', 'too_long']);
    expect(endpointErrors(error)).toEqual({
      url: integrationsText.integrations_webhooks_url_invalid(),
      form: m.error_invalid_request(),
    });
  });

  it('shows only the limit when the workspace has too many endpoints', () => {
    const error = failed('unprocessable', ['body.url', 'url_invalid'], ['body', 'webhook_limit']);
    expect(endpointErrors(error)).toEqual({ form: integrationsText.integrations_webhooks_limit() });
  });
});
