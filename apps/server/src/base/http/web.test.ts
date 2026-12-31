import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createKeyring, type Keyring } from '@kronaut/credentials';
import type { Database } from '@kronaut/db';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, describe, expect, it } from 'vitest';
import { authenticate } from '../../identity/auth/authenticate.ts';
import { authRoutes } from '../../identity/auth/routes.ts';
import { guardSession } from '../../identity/auth/session-guard.ts';
import { createHttpApp, deriveHttpKeys, type HttpDeps } from './pipeline/kernel.ts';
import { systemRoutes } from './system-routes.ts';
import { loadWebApp, webCsp } from './web.ts';

const root = mkdtempSync(join(tmpdir(), 'kronaut-web-'));
mkdirSync(join(root, 'assets'));
writeFileSync(join(root, 'index.html'), '<!doctype html><title>Kronaut</title>');
writeFileSync(join(root, 'assets', 'index-abc123.js'), 'export {};');

afterAll(() => rmSync(root, { recursive: true, force: true }));

const unusedDb: Database = {
  withTenant: () => Promise.reject(new Error('database not available in unit tests')),
  withActor: () => Promise.reject(new Error('database not available in unit tests')),
  sweeps: {} as Database['sweeps'],
  destroy: () => Promise.resolve(),
};

const MEDIA = new URL('https://media.example.test');

function app(web: boolean) {
  const deps: HttpDeps & { readonly keyring: Keyring; readonly mailer: null } = {
    db: unusedDb,
    keys: deriveHttpKeys(randomBytes(32)),
    logger: pino({ level: 'silent' }),
    clock: () => Temporal.Now.instant(),
    publicBaseUrl: 'https://kronaut.example.test',
    readiness: async () => true,
    authenticate,
    guardSession,
    keyring: createKeyring(new Map([[1, randomBytes(32)]])),
    mailer: null,
    ...(web ? { web: loadWebApp(root, MEDIA) } : {}),
  };
  return createHttpApp(deps, [...systemRoutes(deps), ...authRoutes(deps)]);
}

const HTML = { accept: 'text/html,application/xhtml+xml' };

describe('web app serving', () => {
  it('serves the SPA beside the API without shadowing it', async () => {
    const served = app(true);

    const asset = await served.request('/assets/index-abc123.js');
    expect(asset.status).toBe(200);
    expect(asset.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
    expect(asset.headers.get('content-type')).toBe('text/javascript; charset=utf-8');

    const deep = await served.request('/settings', { headers: HTML });
    expect(deep.status).toBe(200);
    expect(await deep.text()).toContain('<title>Kronaut</title>');
    expect(deep.headers.get('content-security-policy')).toBe(webCsp(MEDIA));
    expect(deep.headers.get('content-security-policy')).toContain(
      "img-src 'self' https://media.example.test data:",
    );
    expect(deep.headers.get('content-security-policy')).toContain(
      'media-src blob: https://media.example.test',
    );
    expect(deep.headers.get('content-security-policy')).toContain(
      "connect-src 'self' https://media.example.test; frame-src https://media.example.test;",
    );
    expect(deep.headers.get('cache-control')).toBe('no-cache');
    expect(deep.headers.get('x-content-type-options')).toBe('nosniff');
    expect(deep.headers.get('referrer-policy')).toBe('same-origin');

    const unknown = await served.request('/v1/unknown', { headers: HTML });
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toMatchObject({ error: { code: 'not_found' } });
    expect((await served.request('/v1/me', { headers: HTML })).status).toBe(401);
    expect((await served.request('/settings')).status).toBe(404);

    const before = await app(false).request('/', { headers: HTML });
    expect(before.status).toBe(404);
    expect(before.headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
  });

  it('serves the agent consent page as the SPA, which no other site may frame (ADR-0088)', async () => {
    const page = await app(true).request(
      '/agent-auth/authorize?response_type=code&client_id=kc_1&state=x',
      { headers: HTML },
    );
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('<title>Kronaut</title>');
    expect(page.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(page.headers.get('content-security-policy')).toContain("form-action 'self'");
  });

  it('keeps the review page out of search engines and out of referrers (REV-03)', async () => {
    const page = await app(true).request('/review', { headers: HTML });
    expect(page.status).toBe(200);
    expect(page.headers.get('content-security-policy')).toBe(webCsp(MEDIA));
    expect(page.headers.get('content-security-policy')).not.toContain('unsafe-inline');
    expect(page.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(page.headers.get('referrer-policy')).toBe('no-referrer');

    const other = await app(true).request('/reviewers', { headers: HTML });
    expect(other.headers.get('x-robots-tag')).toBeNull();
    expect(other.headers.get('referrer-policy')).toBe('same-origin');
  });
});
