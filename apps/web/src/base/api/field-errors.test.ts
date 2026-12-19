import { ApiRequestError } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import { m } from '../locale/i18n.ts';
import { byPathAndCode, fieldErrors } from './field-errors.ts';

function failed(code: string, ...details: [path: string, code: string][]) {
  const list = details.map(([path, detailCode]) => ({ path, code: detailCode }));
  return new ApiRequestError(422, { error: { code, message: '', details: list } });
}

const place = byPathAndCode({
  'body.url:url_invalid': ['url', () => 'bad url'],
  'body.name:taken': ['name', () => 'taken'],
});

describe('fieldErrors', () => {
  it('puts every placed detail at its field and adds no form message', () => {
    expect(
      fieldErrors(
        failed('unprocessable', ['body.url', 'url_invalid'], ['body.name', 'taken']),
        place,
      ),
    ).toEqual({ url: 'bad url', name: 'taken' });
  });

  it('adds the form message when one detail has no field, keeping the placed ones', () => {
    const error = failed('unprocessable', ['body.url', 'url_invalid'], ['body.url', 'too_long']);
    expect(fieldErrors(error, place)).toEqual({
      url: 'bad url',
      form: m.error_invalid_request(),
    });
  });

  it('matches path and code together', () => {
    expect(fieldErrors(failed('unprocessable', ['body.name', 'url_invalid']), place)).toEqual({
      form: m.error_invalid_request(),
    });
  });

  it('shows only the form message without details or without an API answer', () => {
    expect(fieldErrors(failed('not_found'), place)).toEqual({ form: m.error_not_found() });
    expect(fieldErrors(new Error('offline'), place)).toEqual({ form: m.error_generic() });
  });
});
