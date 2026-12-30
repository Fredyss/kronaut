import type {
  ClientSecretRegistration,
  MetadataUrlRegistration,
  ProviderRegistration,
  SecretStdin,
} from '@kronaut/core';
import { manifests } from '@kronaut/providers/manifests';

export type { StdinLine } from '@kronaut/core';

export type StdinShape = readonly [] | SecretStdin;

export interface RegistrationShape {
  readonly clientIdLabel: string | null;
  readonly stdin: StdinShape;
}

export type CliRegistration = ClientSecretRegistration | MetadataUrlRegistration;
export type WorkspaceAppSecret = 'client_secret' | 'bot_token';

const REGISTRATIONS: ReadonlyMap<string, ProviderRegistration> = new Map(
  manifests.map((manifest) => [manifest.id, manifest.registration]),
);

export function cliRegistration(provider: string): CliRegistration | undefined {
  const registration = REGISTRATIONS.get(provider);
  const viaCli = registration?.kind === 'client_secret' || registration?.kind === 'metadata_url';
  return viaCli ? registration : undefined;
}

export function clientIdValid(provider: string, clientId: string): boolean {
  const registration = REGISTRATIONS.get(provider);
  return registration?.kind === 'client_secret' && registration.clientIdPattern.test(clientId);
}

function shapeOf(registration: CliRegistration): RegistrationShape {
  return registration.kind === 'client_secret'
    ? { clientIdLabel: registration.clientIdLabel, stdin: registration.stdin }
    : { clientIdLabel: null, stdin: [] };
}

export function registrationShape(provider: string): RegistrationShape | undefined {
  const registration = cliRegistration(provider);
  return registration === undefined ? undefined : shapeOf(registration);
}

export function registrations(): readonly (readonly [string, RegistrationShape])[] {
  return [...REGISTRATIONS.keys()].sort().flatMap((provider) => {
    const shape = registrationShape(provider);
    return shape === undefined ? [] : [[provider, shape] as const];
  });
}

export function registrableProviders(): readonly string[] {
  return registrations().map(([provider]) => provider);
}

const WORKSPACE_APP_SECRETS: readonly WorkspaceAppSecret[] = ['client_secret', 'bot_token'];

export function workspaceAppSecrets(): readonly (readonly [string, WorkspaceAppSecret])[] {
  return WORKSPACE_APP_SECRETS.flatMap((secret) =>
    manifests
      .filter((manifest) => manifest.workspaceApps === true)
      .filter((manifest) => manifest.registration.kind === secret)
      .map((manifest) => [manifest.id, secret] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

export function registerArgs(provider: string, shape: RegistrationShape): string {
  const clientId = shape.clientIdLabel === null ? '' : ` --client-id <${shape.clientIdLabel}>`;
  return `provider-app register ${provider}${clientId}`;
}

function composeLine(stdin: StdinShape, args: string): string {
  if (stdin.length === 0) return `docker compose run --rm cli kronaut ${args}`;
  const format = stdin.length === 1 ? '%s' : String.raw`%s\n%s\n`;
  const envs = stdin.map((line) => `"$${line.env}"`).join(' ');
  return `printf '${format}' ${envs} | docker compose run --rm -T cli kronaut ${args}`;
}

export function registerCommandLine(provider: string): string | null {
  const shape = registrationShape(provider);
  return shape === undefined ? null : composeLine(shape.stdin, registerArgs(provider, shape));
}

export function replaceSecretCommandLine(provider: string): string | null {
  const stdin = registrationShape(provider)?.stdin ?? [];
  return stdin.length === 0 ? null : composeLine(stdin, `provider-app replace-secret ${provider}`);
}

export function removeCommandLine(provider: string): string {
  return composeLine([], `provider-app remove ${provider}`);
}
