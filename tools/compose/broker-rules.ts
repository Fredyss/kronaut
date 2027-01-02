interface SecretMount {
  readonly source: string;
}

interface VolumeMount {
  readonly source?: string;
  readonly target?: string;
  readonly read_only?: boolean;
}

export interface ComposeService {
  readonly environment?: Readonly<Record<string, unknown>> | readonly string[];
  readonly healthcheck?: { readonly test?: readonly string[] };
  readonly secrets?: readonly (string | SecretMount)[];
  readonly volumes?: readonly (string | VolumeMount)[];
  readonly networks?: readonly string[];
}

export interface ComposeFile {
  readonly secrets?: Readonly<Record<string, { readonly file?: string } | null>>;
  readonly volumes?: Readonly<Record<string, unknown>>;
  readonly services: Readonly<Record<string, ComposeService>>;
}

// A key that isn't listed could share another container's files, processes or network, so a new one is added on purpose.
const SERVICE_KEYS = new Set([
  'build',
  'cap_drop',
  'command',
  'cpu_shares',
  'depends_on',
  'entrypoint',
  'environment',
  'healthcheck',
  'image',
  'init',
  'mem_limit',
  'networks',
  'profiles',
  'read_only',
  'restart',
  'secrets',
  'security_opt',
  'stop_grace_period',
  'tmpfs',
  'user',
  'volumes',
]);
const FILE_KEYS = /^(?:name|services|secrets|networks|volumes|x-[a-z-]+)$/;
const HOST_FOLDER =
  /^(?:\.\/(?:media|postgres-init|sites)|\$\{KRONAUT_BACKUP_DIR:-\.\.\/\.\.\/data\/backups\}|\$\{KRONAUT_(SITE|DOCS)_DIR:\?set KRONAUT_\1_DIR in \.env\})$/;
const PORT_USERS = ['media-tls'];
const BROKER_VARIABLE_USERS = ['broker', 'migrate'];
const SOCKET_VOLUME = 'broker_socket';
const KEK = /^kek_\d+$/;
const MEDIA_KEYS = /^media_keys$/;
const SECRET_USERS: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^broker_database_url$/, ['broker']],
  [/^broker_login_password$/, ['migrate']],
  [/^postgres_(?:\w+_)?password$/, ['postgres']],
  [/^operator_database_url$/, ['cli']],
  [/^migration_database_url$/, ['migrate', 'backup', 'cli']],
  // The app gives its KEK up in slice 6 of PRD-010.
  [KEK, ['app', 'broker', 'cli']],
  // The backup copies the files without the key (ADR-0124).
  [MEDIA_KEYS, ['app', 'broker', 'cli', 'media']],
];
const BROKER_ENV =
  /^(?:KRONAUT_(?:PUBLIC_URL|MEDIA_URL|LOG_LEVEL|BROKER_DATABASE_URL_FILE|MEDIA_KEYS_DIR|KEK_\d+_FILE)|TZ)$/;
const BROKER_NETWORKS = ['broker_egress', 'db'];

function secretsOf(service: ComposeService): string[] {
  return (service.secrets ?? []).map((mount) => (typeof mount === 'string' ? mount : mount.source));
}

function volumesOf(service: ComposeService): { source: string; readOnly: boolean }[] {
  return (service.volumes ?? []).map((mount) => {
    if (typeof mount !== 'string') {
      return { source: mount.source ?? '', readOnly: mount.read_only === true };
    }
    const [source = '', , mode = ''] = mount.split(/:(?![-?])/);
    return { source, readOnly: mode.split(',').includes('ro') };
  });
}

function shapeBreaks(name: string, service: ComposeService): string[] {
  return [
    ...(Array.isArray(service.environment) ? [`${name} lists its variables`] : []),
    ...Object.keys(service)
      .filter((key) => !SERVICE_KEYS.has(key) && !(key === 'ports' && PORT_USERS.includes(name)))
      .map((key) => `${name} uses ${key}`),
    ...(name === 'broker' && 'user' in service ? ['broker uses user'] : []),
    ...Object.keys(service.environment ?? {})
      .filter((key) => key.startsWith('KRONAUT_BROKER_') && !BROKER_VARIABLE_USERS.includes(name))
      .map((key) => `${name} gets ${key}`),
  ];
}

function fileBreaks(file: ComposeFile): string[] {
  const { secrets = {}, volumes = {} } = file;
  return [
    ...Object.keys(file)
      .filter((key) => !FILE_KEYS.test(key))
      .map((key) => `the file uses ${key}`),
    ...Object.entries(secrets)
      .filter(([name, secret]) => secret?.file !== `\${KRONAUT_SECRETS_DIR:-../../secrets}/${name}`)
      .map(([name]) => `secret ${name} is not its own file`),
    ...Object.entries(volumes)
      .filter(([, volume]) => volume !== null)
      .map(([name]) => `volume ${name} has options`),
  ];
}

function secretBreaks(name: string, service: ComposeService): string[] {
  return secretsOf(service).flatMap((secret) =>
    SECRET_USERS.filter(([pattern, users]) => pattern.test(secret) && !users.includes(name)).map(
      () => `${name} mounts ${secret}`,
    ),
  );
}

function hostFolderBreaks(name: string, service: ComposeService, named: ReadonlySet<string>) {
  return volumesOf(service)
    .filter(({ source }) => !named.has(source) && !HOST_FOLDER.test(source))
    .map(({ source }) => `${name} mounts ${source}`);
}

function volumeBreaks(name: string, service: ComposeService): string[] {
  return volumesOf(service).flatMap(({ source, readOnly }) => {
    if (source === SOCKET_VOLUME && name !== 'app' && name !== 'broker') {
      return [`${name} mounts the broker's socket`];
    }
    if (source === SOCKET_VOLUME && name === 'app' && !readOnly) {
      return ["app mounts the broker's socket writable"];
    }
    if (source !== SOCKET_VOLUME && name === 'broker' && !(source === 'data' && readOnly)) {
      return [`broker mounts ${source} ${readOnly ? 'read-only' : 'writable'}`];
    }
    return [];
  });
}

function brokerBreaks(service: ComposeService): string[] {
  const allowed = (secret: string): boolean =>
    secret === 'broker_database_url' || KEK.test(secret) || MEDIA_KEYS.test(secret);
  return [
    ...secretsOf(service)
      .filter((secret) => !allowed(secret))
      .map((secret) => `broker mounts ${secret}`),
    ...Object.keys(service.environment ?? {})
      .filter((variable) => !BROKER_ENV.test(variable))
      .map((variable) => `broker gets ${variable}`),
    ...(service.networks ?? ['default'])
      .filter((network) => !BROKER_NETWORKS.includes(network))
      .map((network) => `broker joins ${network}`),
  ];
}

export function brokerRuleBreaks(file: ComposeFile): string[] {
  const { services } = file;
  const named = new Set(Object.keys(file.volumes ?? {}));
  const broken = Object.entries(services).flatMap(([name, service]) => [
    ...shapeBreaks(name, service),
    ...hostFolderBreaks(name, service, named),
    ...secretBreaks(name, service),
    ...volumeBreaks(name, service),
    ...(name === 'broker' ? brokerBreaks(service) : []),
    ...(name !== 'broker' && service.networks?.includes('broker_egress')
      ? [`${name} joins broker_egress`]
      : []),
  ]);
  return [...new Set([...broken, ...fileBreaks(file)])].sort();
}
