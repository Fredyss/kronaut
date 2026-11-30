export type StdinSecret = 'app_secret' | 'client_secret' | 'bot_token';

export interface StdinLine {
  readonly secret: StdinSecret;
  readonly env: string;
}

export type StdinShape =
  | readonly []
  | readonly [StdinLine & { readonly secret: 'app_secret' }]
  | readonly [StdinLine & { readonly secret: 'client_secret' }]
  | readonly [
      StdinLine & { readonly secret: 'client_secret' },
      StdinLine & { readonly secret: 'bot_token' },
    ];

export interface RegistrationShape {
  readonly clientIdLabel: string | null;
  readonly stdin: StdinShape;
}

type SecretStdin = Exclude<StdinShape, readonly []>;

interface SecretApp {
  readonly clientIdLabel: string;
  readonly clientIdPattern: RegExp;
  readonly stdin: SecretStdin;
}

function appSecret(clientIdLabel: string, clientIdPattern: RegExp, env: string): SecretApp {
  return { clientIdLabel, clientIdPattern, stdin: [{ secret: 'app_secret', env }] };
}

function clientSecret(clientIdLabel: string, clientIdPattern: RegExp, env: string): SecretApp {
  return { clientIdLabel, clientIdPattern, stdin: [{ secret: 'client_secret', env }] };
}

const META_APP_ID = /^\d{1,32}$/;
const DISCORD_ID = /^\d{17,20}$/;

const SECRET_APPS = {
  discord: clientSecret('discord client id', DISCORD_ID, 'DISCORD_CLIENT_SECRET'),
  discord_bot: {
    clientIdLabel: 'discord client id',
    clientIdPattern: DISCORD_ID,
    stdin: [
      { secret: 'client_secret', env: 'DISCORD_CLIENT_SECRET' },
      { secret: 'bot_token', env: 'DISCORD_BOT_TOKEN' },
    ],
  },
  facebook: appSecret('meta app id', META_APP_ID, 'META_APP_SECRET'),
  instagram: appSecret('instagram app id', META_APP_ID, 'INSTAGRAM_APP_SECRET'),
  linkedin: clientSecret('linkedin client id', /^[A-Za-z0-9]{1,64}$/, 'LINKEDIN_CLIENT_SECRET'),
  pinterest: clientSecret('pinterest app id', /^\d{1,32}$/, 'PINTEREST_APP_SECRET'),
  threads: appSecret('threads app id', META_APP_ID, 'THREADS_APP_SECRET'),
  x_com: clientSecret('x oauth 2.0 client id', /^[A-Za-z0-9_-]{1,128}$/, 'X_CLIENT_SECRET'),
  youtube: clientSecret(
    'google client id',
    /^[0-9]{1,32}-[a-z0-9]{1,64}\.apps\.googleusercontent\.com$/,
    'GOOGLE_CLIENT_SECRET',
  ),
} satisfies Record<string, SecretApp>;

export type SecretAppProvider = keyof typeof SECRET_APPS;

export function isSecretAppProvider(provider: string): provider is SecretAppProvider {
  return Object.hasOwn(SECRET_APPS, provider);
}

export function clientIdValid(provider: SecretAppProvider, clientId: string): boolean {
  return SECRET_APPS[provider].clientIdPattern.test(clientId);
}

const SHAPES: ReadonlyMap<string, RegistrationShape> = new Map<string, RegistrationShape>([
  ['bluesky', { clientIdLabel: null, stdin: [] }],
  ...Object.entries(SECRET_APPS).map(
    ([provider, { clientIdLabel, stdin }]): [string, RegistrationShape] => [
      provider,
      { clientIdLabel, stdin },
    ],
  ),
]);

export function registrationShape(provider: string): RegistrationShape | undefined {
  return SHAPES.get(provider);
}

export function registrations(): readonly (readonly [string, RegistrationShape])[] {
  return [...SHAPES.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

export function registrableProviders(): readonly string[] {
  return registrations().map(([provider]) => provider);
}

export function registerArgs(provider: string, shape: RegistrationShape): string {
  const clientId = shape.clientIdLabel === null ? '' : ` --client-id <${shape.clientIdLabel}>`;
  return `provider-app register ${provider}${clientId}`;
}

export function registerCommandLine(provider: string): string | null {
  const shape = SHAPES.get(provider);
  if (shape === undefined) return null;
  const register = `cli kronaut ${registerArgs(provider, shape)}`;
  if (shape.stdin.length === 0) return `docker compose run --rm ${register}`;
  const format = shape.stdin.length === 1 ? '%s' : String.raw`%s\n%s\n`;
  const envs = shape.stdin.map((line) => `"$${line.env}"`).join(' ');
  return `printf '${format}' ${envs} | docker compose run --rm -T ${register}`;
}
