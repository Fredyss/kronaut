import { parseArgs } from 'node:util';
import type { ClientSecretRegistration } from '@kronaut/core';
import { parseBaseUrl, parseUuid, requireEnv } from '../../base/config/env.ts';
import { cliRegistration, type StdinShape } from '../../base/providers/registration.ts';
import { keyring, positionals, stderrLogger, withDatabase } from './context.ts';
import { UsageError } from './errors.ts';
import { removeApp } from './provider-app-remove.ts';
import { replaceAppSecret } from './provider-app-secret.ts';
import type { AppSecrets, ProviderAppCommandDeps } from './provider-app-store.ts';
import {
  activateKey,
  createKey,
  deleteKey,
  listKeys,
  REVIEW_STATES,
  type ReviewState,
  registerMetadataApp,
  registerSecretApp,
  setReviewState,
} from './provider-apps.ts';

function withOperator<T>(fn: (deps: ProviderAppCommandDeps) => Promise<T>): Promise<T> {
  return withDatabase('KRONAUT_OPERATOR_DATABASE_URL', (db) => fn({ db, logger: stderrLogger }));
}

async function keyCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub === 'create') {
    const [appId = ''] = positionals(rest, 1);
    const ring = keyring();
    const kid = await withOperator((deps) =>
      createKey({ ...deps, keyring: ring }, parseUuid('app-id', appId)),
    );
    process.stdout.write(`${kid}\n`);
    return;
  }
  if (sub === 'activate' || sub === 'delete') {
    const [appId = '', kid = ''] = positionals(rest, 2);
    const action = sub === 'activate' ? activateKey : deleteKey;
    await withOperator((deps) => action(deps, parseUuid('app-id', appId), kid));
    return;
  }
  if (sub === 'list') {
    const [appId = ''] = positionals(rest, 1);
    const keys = await withOperator((deps) => listKeys(deps, parseUuid('app-id', appId)));
    for (const key of keys) {
      process.stdout.write(`${key.kid}\t${key.status}\t${key.createdAt.toISOString()}\n`);
    }
    return;
  }
  throw new UsageError((m) => m.unknown_key_command({}));
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) throw new UsageError((m) => m.secret_stdin_tty({}));
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk as Uint8Array));
  const raw = Buffer.concat(chunks);
  for (const chunk of chunks) chunk.fill(0);
  const text = raw.toString('utf8').trim();
  raw.fill(0);
  if (text === '') throw new UsageError((m) => m.secret_stdin_empty({}));
  return text;
}

async function readStdinSecrets(stdin: StdinShape): Promise<AppSecrets> {
  switch (stdin.length) {
    case 0:
      throw new Error('unreachable: no stdin lines to read');
    case 1: {
      const text = await readStdin();
      if (/[\r\n]/.test(text)) throw new UsageError((m) => m.secret_stdin_lines({}));
      return { clientSecret: text };
    }
    case 2: {
      const text = await readStdin();
      const [clientSecret = '', botToken = '', ...rest] = text
        .split(/\r?\n/)
        .map((line) => line.trim());
      if (clientSecret === '' || botToken === '' || rest.length > 0)
        throw new UsageError((m) => m.bot_token_stdin_lines({}));
      return { clientSecret, botToken };
    }
    default: {
      const unreachable: never = stdin;
      return unreachable;
    }
  }
}

async function registerWithoutSecrets(provider: string): Promise<void> {
  const publicUrl = parseBaseUrl(
    'KRONAUT_PUBLIC_URL',
    requireEnv(process.env, 'KRONAUT_PUBLIC_URL'),
  );
  const ring = keyring();
  const id = await withOperator((deps) =>
    registerMetadataApp({ ...deps, keyring: ring }, provider, publicUrl),
  );
  process.stdout.write(`${id}\n`);
}

async function registerWithSecrets(
  provider: string,
  clientId: string | undefined,
  registration: ClientSecretRegistration,
): Promise<void> {
  if (clientId === undefined || !registration.clientIdPattern.test(clientId)) {
    const option = `--client-id <${provider} app id>`;
    throw new UsageError((m) => m.option_required({ option }));
  }
  const secrets = await readStdinSecrets(registration.stdin);
  const ring = keyring();
  const id = await withOperator((deps) =>
    registerSecretApp({ ...deps, keyring: ring }, provider, clientId, secrets),
  );
  process.stdout.write(`${id}\n`);
}

function oneProvider(args: readonly string[]) {
  const [provider, ...extra] = args;
  if (provider === undefined || extra.length > 0)
    throw new UsageError((m) => m.expected_one_provider({}));
  const registration = cliRegistration(provider);
  if (registration === undefined) throw new UsageError((m) => m.provider_unsupported({}));
  return { provider, registration };
}

function providerAndClientId(args: readonly string[]) {
  const { values, positionals: names } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: { 'client-id': { type: 'string' } },
  });
  return { ...oneProvider(names), clientId: values['client-id']?.trim() };
}

async function registerCommand(args: readonly string[]): Promise<void> {
  const { provider, registration, clientId } = providerAndClientId(args);
  if (registration.kind === 'client_secret') {
    await registerWithSecrets(provider, clientId, registration);
    return;
  }
  if (clientId !== undefined) throw new UsageError((m) => m.bluesky_client_id({}));
  await registerWithoutSecrets(provider);
}

async function removeCommand(args: readonly string[]): Promise<void> {
  const { provider, clientId } = providerAndClientId(args);
  const id = await withOperator((deps) => removeApp(deps, provider, clientId));
  process.stdout.write(`${id}\n`);
}

async function replaceSecretCommand(args: readonly string[]): Promise<void> {
  const { provider, registration, clientId } = providerAndClientId(args);
  if (registration.kind !== 'client_secret')
    throw new UsageError((m) => m.provider_without_secret({ provider }));
  const secrets = await readStdinSecrets(registration.stdin);
  const ring = keyring();
  const id = await withOperator((deps) =>
    replaceAppSecret({ ...deps, keyring: ring }, provider, secrets, clientId),
  );
  process.stdout.write(`${id}\n`);
}

function isReviewState(value: string): value is ReviewState {
  return (REVIEW_STATES as readonly string[]).includes(value);
}

async function reviewCommand(args: readonly string[]): Promise<void> {
  const [provider, state, ...extra] = args;
  if (provider === undefined || state === undefined || extra.length > 0)
    throw new UsageError((m) => m.expected_review_args({}));
  if (!isReviewState(state)) throw new UsageError((m) => m.review_state_invalid({}));
  const id = await withOperator((deps) => setReviewState(deps, provider, state));
  process.stdout.write(`${id}\n`);
}

export async function providerAppCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub === 'register') {
    await registerCommand(rest);
    return;
  }
  if (sub === 'replace-secret') {
    await replaceSecretCommand(rest);
    return;
  }
  if (sub === 'remove') {
    await removeCommand(rest);
    return;
  }
  if (sub === 'key') {
    await keyCommand(rest);
    return;
  }
  if (sub === 'review') {
    await reviewCommand(rest);
    return;
  }
  throw new UsageError((m) => m.unknown_provider_app_command({}));
}
