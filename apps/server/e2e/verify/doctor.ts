import { request } from '@playwright/test';
import { AUTH_FILE, readLiveState } from './state.ts';

type Check = { readonly name: string; readonly ok: boolean; readonly detail: string };

async function probe(baseUrl: string, path: string, auth: boolean): Promise<Check> {
  const context = await request.newContext({
    baseURL: baseUrl,
    ...(auth ? { storageState: AUTH_FILE } : {}),
  });
  try {
    const response = await context.get(path, { failOnStatusCode: false });
    return { name: `GET ${path}`, ok: response.ok(), detail: `HTTP ${response.status()}` };
  } catch (err) {
    return { name: `GET ${path}`, ok: false, detail: (err as Error).message };
  } finally {
    await context.dispose();
  }
}

async function checks(): Promise<readonly Check[]> {
  const read = await readLiveState();
  if (read.kind === 'none') {
    return [{ name: 'state', ok: false, detail: 'no instance; run pnpm verify:launch' }];
  }
  if (read.kind === 'broken') return [{ name: 'state', ok: false, detail: read.reason }];
  if (read.kind === 'stale') {
    return [
      {
        name: 'process',
        ok: false,
        detail: `no instance answers at ${read.state.baseUrl} (pid ${read.state.pid}); run pnpm verify:cleanup, then pnpm verify:launch`,
      },
    ];
  }
  const { baseUrl, pid } = read.state;
  return [
    { name: 'process', ok: true, detail: `pid ${pid}, ${baseUrl}` },
    await probe(baseUrl, '/healthz', false),
    await probe(baseUrl, '/v1/me', true),
  ];
}

const results = await checks();
for (const check of results) {
  process.stdout.write(`${check.ok ? 'ok  ' : 'FAIL'} ${check.name}: ${check.detail}\n`);
}
process.exit(results.every((check) => check.ok) ? 0 : 1);
