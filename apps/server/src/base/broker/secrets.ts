import { AsyncLocalStorage } from 'node:async_hooks';
import type { ProviderLogger } from '@kronaut/core';

// Shorter values would take ordinary words out of names.
const SHORTEST = 8;
const REMOVED = '[removed]';

// What a stored credential holds besides its secrets. A field that isn't named here counts as a secret.
const PUBLIC_FIELDS: ReadonlySet<string> = new Set([
  'botId',
  'botUserId',
  'channelId',
  'chatId',
  'did',
  'expectedDid',
  'guildId',
  'handle',
  'issuedAt',
  'issuer',
  'kid',
  'pds',
  'scopes',
  'shown',
  'tokenEndpoint',
  'userId',
  'webhookId',
  'x',
  'y',
]);

interface Held {
  readonly secrets: Set<string>;
  // Addresses that work without a token. The one a network then names as the post's own is public.
  readonly links: Set<string>;
}

const held = new AsyncLocalStorage<Held>();

export function keepingSecrets<T>(run: () => Promise<T>): Promise<T> {
  return held.run({ secrets: new Set(), links: new Set() }, run);
}

// Base64 of a longer text shows the secret in one of three ways, depending on where it starts. The characters that
// also depend on its neighbours are cut off.
function inBase64(secret: string): string[] {
  const bytes = Buffer.from(secret, 'utf8');
  return [0, 1, 2].flatMap((shift) => {
    const padded = Buffer.concat([Buffer.alloc(shift), bytes]);
    const from = Math.ceil((shift * 8) / 6);
    const text = padded.toString('base64url').slice(from, Math.floor((padded.length * 8) / 6));
    return [text, text.replaceAll('-', '+').replaceAll('_', '/')];
  });
}

function inForm(secret: string): string {
  return new URLSearchParams({ s: secret }).toString().slice(2);
}

function hold(secret: string, secrets: Set<string> | undefined): void {
  if (secrets === undefined || secret.length < SHORTEST) return;
  secrets.add(secret);
  for (const encoded of [encodeURIComponent(secret), inForm(secret)]) {
    secrets.add(encoded);
    secrets.add(encoded.replace(/%[0-9A-F]{2}/g, (byte) => byte.toLowerCase()));
  }
  for (const encoded of inBase64(secret)) secrets.add(encoded);
}

export function holdSecret(secret: string): void {
  hold(secret, held.getStore()?.secrets);
}

export function holdLinks(value: unknown): void {
  if (typeof value === 'string' && value.startsWith('https://')) {
    hold(value, held.getStore()?.links);
  }
  if (typeof value !== 'object' || value === null) return;
  for (const inner of Object.values(value)) holdLinks(inner);
}

export function holdSecretsOf(value: unknown): void {
  if (typeof value === 'string') holdSecret(value);
  if (typeof value !== 'object' || value === null) return;
  for (const [name, inner] of Object.entries(value)) {
    if (!PUBLIC_FIELDS.has(name)) holdSecretsOf(inner);
  }
}

function clean(text: string, secrets: readonly string[]): string {
  return secrets.reduce((rest, secret) => rest.replaceAll(secret, REMOVED), text);
}

function cleanDeep(value: unknown, secrets: readonly string[]): unknown {
  if (typeof value === 'string') return clean(value, secrets);
  if (Array.isArray(value)) return value.map((inner) => cleanDeep(inner, secrets));
  if (typeof value !== 'object' || value === null) return value;
  if (Object.getPrototypeOf(value) !== Object.prototype) return value;
  return Object.fromEntries(
    Object.entries(value).map(([name, inner]) => [clean(name, secrets), cleanDeep(inner, secrets)]),
  );
}

function cleaned(value: unknown, secrets: readonly string[]): unknown {
  if (secrets.length === 0) return value;
  return cleanDeep(
    value,
    [...secrets].sort((a, b) => b.length - a.length),
  );
}

// Takes every secret this action opened or received out of a text, or out of all texts in plain data.
export function withoutSecrets<T>(value: T): T {
  const store = held.getStore();
  return store === undefined ? value : (cleaned(value, [...store.secrets, ...store.links]) as T);
}

// For the address of a post that is live, which the network's working state may hold as well.
export function publicAddress(url: string): string {
  const store = held.getStore();
  return store === undefined ? url : (cleaned(url, [...store.secrets]) as string);
}

export function secretFreeLogger(logger: ProviderLogger): ProviderLogger {
  const at =
    (level: keyof ProviderLogger) =>
    (fields: Record<string, unknown>, msg: string): void =>
      logger[level](withoutSecrets(fields), withoutSecrets(msg));
  return { debug: at('debug'), info: at('info'), warn: at('warn'), error: at('error') };
}
