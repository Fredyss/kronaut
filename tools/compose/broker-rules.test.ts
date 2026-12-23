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
  return brokerRuleBreaks({ services });
}

const secret = (name: string, ...added: (string | { source: string })[]) =>
  changed(name, { secrets: [...(service(name).secrets ?? []), ...added] });
const volumes = (name: string, ...mounts: NonNullable<ComposeService['volumes']>) =>
  changed(name, { volumes: mounts });

describe('the broker in the self-hosted stack (ADR-0095)', () => {
  it('keeps every mount rule, also with the website container', () => {
    expect(service('broker').secrets).toEqual(['broker_database_url', 'kek_1']);
    expect(service('app').volumes).toContain('broker_socket:/run/kronaut-broker:ro');
    expect(brokerRuleBreaks(real)).toEqual([]);
    expect(brokerRuleBreaks(read('compose.sites.yaml'))).toEqual([]);
  });

  it.each(['app', 'migrate', 'cli', 'media', 'backup', 'postgres'])(
    'fails when %s mounts the login of the broker',
    (name) => {
      expect(secret(name, 'broker_database_url')).toEqual([`${name} mounts broker_database_url`]);
      expect(secret(name, { source: 'broker_database_url' })).toHaveLength(1);
    },
  );

  it('fails when a password of the broker is mounted anywhere else', () => {
    expect(secret('app', 'broker_login_password')).toHaveLength(1);
    expect(secret('broker', 'broker_login_password')).toHaveLength(1);
    expect(secret('migrate', 'postgres_broker_password')).toHaveLength(1);
  });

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
    expect(volumes('broker', '../../secrets:/s:ro')).toHaveLength(1);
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
    expect(changed('broker', { ports: ['8080:8080'] })).toHaveLength(1);
    expect(changed('broker', { networks: ['db', 'egress'] })).toEqual(['broker joins egress']);
    expect(changed('app', { networks: ['db', 'broker_egress'] })).toHaveLength(1);
  });

  it('fails when a KEK, the owner login or the operator login goes where it should not', () => {
    expect(secret('media', 'kek_2')).toEqual(['media mounts kek_2']);
    expect(secret('app', 'migration_database_url')).toHaveLength(1);
    expect(secret('app', 'operator_database_url')).toHaveLength(1);
    expect(secret('broker', 'kek_2')).toEqual([]);
  });
});
