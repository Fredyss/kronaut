import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

function compose(path: string): string {
  return readFileSync(join(import.meta.dirname, '../../infra/compose', path), 'utf8');
}

const file = parse(compose('compose.media.yaml'));
const caddyfile = compose('media/Caddyfile');

describe('the media proxy that faces the internet', () => {
  it('reaches only the media container, with no secret and no rights on the server', () => {
    const { image, tmpfs, restart, mem_limit, cpu_shares, depends_on, environment, ...proxy } =
      file.services['media-tls'];
    expect(image).toMatch(/^caddy:[\d.]+-alpine@sha256:[0-9a-f]{64}$/);
    expect(Object.keys(environment)).toEqual(['KRONAUT_MEDIA_URL', 'TZ']);
    expect(proxy).toEqual({
      entrypoint: ['sh', '/etc/caddy/media/start.sh'],
      command: ['run'],
      user: '65532:65532',
      read_only: true,
      cap_drop: ['ALL'],
      security_opt: ['no-new-privileges:true'],
      ports: ['80:8080', '443:8443'],
      volumes: ['./media:/etc/caddy/media:ro', 'media-tls:/data/caddy'],
      networks: ['media', 'media-public'],
    });
  });

  it('keeps the signature and the file name of a link out of its logs', () => {
    const query = caddyfile.match(/request>uri query \{([^}]*)\}/)?.[1];
    expect(query?.trim().split(/\s*\n\s*/)).toEqual([
      'replace name REDACTED',
      'replace sig REDACTED',
    ]);
  });

  it('changes nothing else in the stack but the memory of media', () => {
    expect(Object.keys(file.services)).toEqual(['media', 'media-tls']);
    expect(file.services.media).toEqual({ mem_limit: '512m' });
    expect(file.networks).toEqual({ 'media-public': {} });
    expect(file.volumes).toEqual({ 'media-tls': null });
    expect(Object.keys(file)).toEqual(['services', 'networks', 'volumes']);
  });
});
