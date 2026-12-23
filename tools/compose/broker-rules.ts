interface SecretMount {
  readonly source: string;
}

interface VolumeMount {
  readonly source?: string;
  readonly target?: string;
  readonly read_only?: boolean;
}

export interface ComposeService {
  readonly environment?: Readonly<Record<string, unknown>>;
  readonly secrets?: readonly (string | SecretMount)[];
  readonly volumes?: readonly (string | VolumeMount)[];
  readonly networks?: readonly string[];
  readonly ports?: readonly unknown[];
}

export interface ComposeFile {
  readonly services: Readonly<Record<string, ComposeService>>;
}

const SOCKET_VOLUME = 'broker_socket';
const KEK = /^kek_\d+$/;
const SECRET_USERS: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^broker_database_url$/, ['broker']],
  [/^broker_login_password$/, ['migrate']],
  [/^postgres_broker_password$/, ['postgres']],
  [/^operator_database_url$/, ['cli']],
  [/^migration_database_url$/, ['migrate', 'backup', 'cli']],
  // The app gives its KEK up in slice 6 of PRD-010.
  [KEK, ['app', 'broker', 'cli']],
];
const BROKER_ENV =
  /^(?:KRONAUT_(?:PUBLIC_URL|MEDIA_URL|LOG_LEVEL|BROKER_DATABASE_URL_FILE|KEK_\d+_FILE)|TZ)$/;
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

function secretBreaks(name: string, service: ComposeService): string[] {
  return secretsOf(service).flatMap((secret) =>
    SECRET_USERS.filter(([pattern, users]) => pattern.test(secret) && !users.includes(name)).map(
      () => `${name} mounts ${secret}`,
    ),
  );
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
  const allowed = (secret: string): boolean => secret === 'broker_database_url' || KEK.test(secret);
  return [
    ...secretsOf(service)
      .filter((secret) => !allowed(secret))
      .map((secret) => `broker mounts ${secret}`),
    ...Object.keys(service.environment ?? {})
      .filter((variable) => !BROKER_ENV.test(variable))
      .map((variable) => `broker gets ${variable}`),
    ...(service.ports === undefined ? [] : ['broker publishes a port']),
    ...(service.networks ?? ['default'])
      .filter((network) => !BROKER_NETWORKS.includes(network))
      .map((network) => `broker joins ${network}`),
  ];
}

export function brokerRuleBreaks({ services }: ComposeFile): string[] {
  const broken = Object.entries(services).flatMap(([name, service]) => [
    ...secretBreaks(name, service),
    ...volumeBreaks(name, service),
    ...(name === 'broker' ? brokerBreaks(service) : []),
    ...(name !== 'broker' && service.networks?.includes('broker_egress')
      ? [`${name} joins broker_egress`]
      : []),
  ]);
  return [...new Set(broken)].sort();
}
