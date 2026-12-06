import { describe, expect, it } from 'vitest';
import { isAccessLogin, refusal } from './api.ts';

const API = 'https://kronaut.example.com/v1/workspaces/ws_1/posts';
const LOGIN = 'https://team.cloudflareaccess.com/cdn-cgi/access/login/kronaut.example.com';

describe('isAccessLogin', () => {
  it('spots a redirect to the Access login, absolute or relative', () => {
    expect(isAccessLogin(302, LOGIN, API)).toBe(true);
    expect(isAccessLogin(302, '/cdn-cgi/access/login/kronaut.example.com', API)).toBe(true);
  });

  it('leaves other answers, HTML errors and other redirects alone', () => {
    expect(isAccessLogin(200, undefined, API)).toBe(false);
    expect(isAccessLogin(502, undefined, API)).toBe(false);
    expect(isAccessLogin(302, 'https://kronaut.example.com/login', API)).toBe(false);
    expect(isAccessLogin(200, LOGIN, API)).toBe(false);
  });
});

describe('refusal', () => {
  it('points a 401 or 403 at the Access token and policy, other statuses not', () => {
    expect(refusal('/v1/x', 403)).toContain('check CF_ACCESS_CLIENT_ID');
    expect(refusal('/v1/x', 401)).toContain('check CF_ACCESS_CLIENT_ID');
    expect(refusal('/v1/x', 502)).toBe('GET /v1/x answered 502');
  });
});
