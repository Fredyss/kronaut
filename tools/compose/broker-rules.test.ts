import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { brokerRuleBreaks, type ComposeFile, type ComposeService } from './broker-rules.ts';

const COMPOSE = join(import.meta.dirname, '../../infra/compose');

function read(file: string): ComposeFile {
  return parse(readFileSync(join(COMPOSE, file), 'utf8'), { merge: true }) as ComposeFile;
}

const real = read('compose.yaml');

function service(name: string): ComposeService {
  const found = real.services[name];
  if (found === undefined) throw new Error(`no service ${name}`);
  return found;
}

function changed(name: string, change: ComposeService): string[] {
  const services = { ...real.services, [name]: { ...service(name), ...change } };
  return brokerRuleBreaks({ ...real, services });
}

const secret = (name: string, ...added: (string | { source: string })[]) =>
  changed(name, { secrets: [...(service(name).secrets ?? []), ...added] });
const volumes = (name: string, ...mounts: NonNullable<ComposeService['volumes']>) =>
  changed(name, { volumes: mounts });

describe('the broker in the self-hosted stack (ADR-0095)', () => {
  it('keeps every mount rule, also with the website and media containers', () => {
    expect(service('broker').secrets).toEqual(['broker_database_url', 'kek_1', 'media_keys']);
    expect(service('app').volumes).toContain('broker_socket:/run/kronaut-broker:ro');
    expect(brokerRuleBreaks(real)).toEqual([]);
    expect(brokerRuleBreaks(read('compose.sites.yaml'))).toEqual([]);
    expect(brokerRuleBreaks(read('compose.media.yaml'))).toEqual([]);
  });

  it.each(['app', 'migrate', 'cli', 'media', 'backup', 'postgres'])(
    'fails when %s mounts the login of the broker',
    (name) => {
      expect(secret(name, 'broker_database_url')).toEqual([`${name} mounts broker_database_url`]);
      expect(secret(name, { source: 'broker_database_url' })).toHaveLength(1);
    },
  );

  it.each(['migrate', 'backup', 'postgres', 'cloudflared'])(
    'fails when %s mounts the media keys (ADR-0124)',
    (name) => expect(secret(name, 'media_keys')).toEqual([`${name} mounts media_keys`]),
  );

  it.each(['app', 'broker', 'media', 'cli'])('gives %s the media keys (ADR-0124)', (name) => {
    expect(service(name).secrets).toContain('media_keys');
    expect(service(name).environment).toMatchObject({
      KRONAUT_MEDIA_KEYS_DIR: '/run/secrets/media_keys',
    });
  });

  it('fails when a password of the broker is mounted anywhere else', () => {
    expect(secret('app', 'broker_login_password')).toHaveLength(1);
    expect(secret('broker', 'broker_login_password')).toHaveLength(1);
    expect(secret('migrate', 'postgres_broker_password')).toHaveLength(1);
  });

  it.each(['postgres_password', 'postgres_app_password', 'postgres_operator_password'])(
    'fails when anything but postgres mounts %s',
    (name) => expect(secret('app', name)).toEqual([`app mounts ${name}`]),
  );

  it('fails when anything but app and broker mounts the socket volume', () => {
    expect(volumes('media', 'broker_socket:/run/kronaut-broker:ro')).toEqual([
      "media mounts the broker's socket",
    ]);
  });

  it('fails when app mounts the socket volume writable', () => {
    const expected = ["app mounts the broker's socket writable"];
    expect(volumes('app', 'broker_socket:/run/kronaut-broker')).toEqual(expected);
    expect(volumes('app', 'broker_socket:/run/kronaut-broker:rw')).toEqual(expected);
    expect(volumes('app', { source: 'broker_socket', target: '/x' })).toEqual(expected);
    expect(volumes('app', { source: 'broker_socket', target: '/x', read_only: true })).toEqual([]);
  });

  it('fails when the broker mounts the uploads writable, or anything else', () => {
    expect(volumes('broker', 'data:/data')).toEqual(['broker mounts data writable']);
    expect(volumes('broker', '../../secrets:/s:ro')).toContain(
      'broker mounts ../../secrets read-only',
    );
  });

  it.each([
    'kronaut_secret',
    'database_url',
    'migration_database_url',
    'operator_database_url',
    'smtp_password',
  ])('fails when the broker mounts %s', (name) => {
    expect(secret('broker', name)).toEqual([`broker mounts ${name}`]);
  });

  it('fails when the broker gets the instance secret or another login as a variable', () => {
    for (const variable of ['KRONAUT_SECRET', 'KRONAUT_SECRET_FILE', 'KRONAUT_DATABASE_URL']) {
      const environment = { ...service('broker').environment, [variable]: 'x' };
      expect(changed('broker', { environment })).toEqual([`broker gets ${variable}`]);
    }
  });

  it('fails when the broker publishes a port or shares a network with the outside of the app', () => {
    expect(changed('broker', { ports: ['8080:8080'] } as ComposeService)).toEqual([
      'broker uses ports',
    ]);
    expect(changed('broker', { networks: ['db', 'egress'] })).toEqual(['broker joins egress']);
    expect(changed('app', { networks: ['db', 'broker_egress'] })).toHaveLength(1);
  });

  it.each(['app', 'media', 'postgres'])('fails when %s publishes a port', (name) => {
    expect(changed(name, { ports: ['3000:3000'] } as ComposeService)).toEqual([
      `${name} uses ports`,
    ]);
  });

  it.each([
    ['volumes_from', ['broker']],
    ['pid', 'service:broker'],
    ['network_mode', 'service:broker'],
    ['extends', { service: 'broker' }],
    ['env_file', '.env'],
    ['privileged', true],
  ])('fails when a service uses %s', (key, value) => {
    for (const name of ['app', 'broker']) {
      expect(changed(name, { [key]: value })).toEqual([`${name} uses ${key}`]);
    }
  });

  it('fails when the broker runs as another user', () => {
    expect(changed('broker', { user: '0:0' } as ComposeService)).toEqual(['broker uses user']);
  });

  it('fails when a service mounts the folder of the secrets or the Docker socket', () => {
    for (const source of ['../../secrets', '../..', '/var/run/docker.sock']) {
      expect(volumes('app', `${source}:/x:ro`)).toEqual([`app mounts ${source}`]);
    }
  });

  it('fails when the login of the broker reaches the app as a variable', () => {
    const environment = { ...service('app').environment, KRONAUT_BROKER_DATABASE_URL: 'x' };
    expect(changed('app', { environment })).toEqual(['app gets KRONAUT_BROKER_DATABASE_URL']);
  });

  it('fails when a service lists its variables, or the file includes another one', () => {
    expect(changed('app', { environment: ['KRONAUT_BROKER_DATABASE_URL=x'] })).toEqual([
      'app lists its variables',
    ]);
    const more = { ...real, include: ['other.yaml'] } as ComposeFile;
    expect(brokerRuleBreaks(more)).toEqual(['the file uses include']);
  });

  it('checks the health of the broker over the socket the app cannot fill', () => {
    const probe = service('broker').healthcheck?.test?.join(' ');
    expect(probe).toContain("connect('/tmp/kronaut-broker-probe.sock'");
    expect(probe).not.toContain('/run/kronaut-broker');
  });

  it('fails when another name stands for the login or the socket volume', () => {
    const other = real.secrets?.broker_database_url ?? null;
    expect(brokerRuleBreaks({ ...real, secrets: { ...real.secrets, other } })).toEqual([
      'secret other is not its own file',
    ]);
    const twin = { name: 'kronaut_broker_socket' };
    expect(brokerRuleBreaks({ ...real, volumes: { ...real.volumes, twin } })).toEqual([
      'volume twin has options',
    ]);
  });

  it('fails when a KEK, the owner login or the operator login goes where it should not', () => {
    expect(secret('media', 'kek_2')).toEqual(['media mounts kek_2']);
    expect(secret('app', 'migration_database_url')).toHaveLength(1);
    expect(secret('app', 'operator_database_url')).toHaveLength(1);
    expect(secret('broker', 'kek_2')).toEqual([]);
  });
});
