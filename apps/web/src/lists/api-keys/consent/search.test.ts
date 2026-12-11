import { describe, expect, it } from 'vitest';
import { authorizeRequest, consentSearch, parseSearch, stringifySearch } from './search.ts';

const RESOURCE = 'https://kronaut.example.test/v1/workspaces/ws_abc123/mcp';

describe('authorize search', () => {
  it('keeps opaque authorize values byte for byte through a parse and a rewrite', () => {
    const raw =
      '?response_type=code&state=12345678901234567890&code_challenge=1e3&scope=posts%3Aread+posts%3Adraft';
    const parsed = parseSearch(raw);
    expect(parsed).toMatchObject({
      state: '12345678901234567890',
      code_challenge: '1e3',
      scope: 'posts:read posts:draft',
    });
    expect(parseSearch(stringifySearch(parsed))).toEqual(parsed);
  });

  it('leaves the JSON reading of other routes alone', () => {
    expect(parseSearch('?page=2&view=list')).toEqual({ page: 2, view: 'list' });
    expect(stringifySearch({ page: 2, view: 'list' })).toBe('?page=2&view=list');
  });

  it('keeps only string values the page may send on', () => {
    expect(consentSearch({ state: 7, client_id: 'kc_1', other: 'x' })).toEqual({
      client_id: 'kc_1',
    });
    expect(consentSearch({ state: 'x'.repeat(2049) })).toEqual({});
  });

  it('routes the request to the workspace its resource names', () => {
    const search = {
      client_id: 'kc_1',
      redirect_uri: 'https://chat.example.test/cb',
      resource: RESOURCE,
    };
    expect(authorizeRequest(search)?.workspaceId).toBe('ws_abc123');
    expect(
      authorizeRequest({ ...search, resource: 'https://kronaut.example.test/v1/mcp' }),
    ).toBeNull();
    expect(authorizeRequest({ ...search, resource: 'not a url' })).toBeNull();
    expect(authorizeRequest({ client_id: 'kc_1', resource: RESOURCE })).toBeNull();
  });
});
