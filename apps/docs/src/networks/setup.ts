import type { ProviderManifest, ProviderRegistration } from '@kronaut/core';
import { messages } from '../repo.ts';

const HOST = 'https://kronaut.example.com';
const text = messages('system');

function message(key: string): string {
  const value = text[key];
  if (typeof value !== 'string') throw new Error(`The message ${key} is missing.`);
  return value;
}

function steps(id: string): string[] {
  const found: string[] = [];
  for (let step = 1; `system_guide_${id}_step_${step}` in text; step += 1) {
    const url = (kind: string) => `\`${HOST}/v1/meta/${id}/${kind}\``;
    found.push(
      message(`system_guide_${id}_step_${step}`)
        .replace('{deauthorizeUrl}', url('deauthorize'))
        .replace('{deletionUrl}', url('deletion')),
    );
  }
  return found.map((line, index) => `${index + 1}. ${line}`);
}

function command(id: string, registration: ProviderRegistration): string | null {
  if (registration.kind === 'metadata_url') {
    return `docker compose run --rm cli kronaut provider-app register ${id}`;
  }
  if (registration.kind !== 'client_secret') return null;
  const format = registration.stdin.map(() => '%s').join(String.raw`\n`);
  const end = registration.stdin.length > 1 ? String.raw`\n` : '';
  const secrets = registration.stdin.map(({ env }) => `"$${env}"`).join(' ');
  return `printf '${format}${end}' ${secrets} | docker compose run --rm -T cli kronaut provider-app register ${id} --client-id <${registration.clientIdLabel}>`;
}

function caveats({ setupCaveats = [] }: ProviderManifest): string[] {
  return setupCaveats.map(
    ({ kind, checked }) => `- ${message(`system_guide_caveat_${kind}`)} (Checked ${checked}.)`,
  );
}

function scopes(manifest: ProviderManifest): string[] {
  const asked = 'scopes' in manifest.auth ? (manifest.auth.scopes ?? []) : [];
  return asked.map((scope) => `- \`${scope}\``);
}

function section(title: string, lines: readonly string[]): string[] {
  return lines.length === 0 ? [] : [`### ${title}`, '', ...lines, ''];
}

export function setupMarkdown(manifest: ProviderManifest): string {
  const line = command(manifest.id, manifest.registration);
  const redirect = manifest.registration.kind === 'client_secret';
  const hint = redirect
    ? message('system_guide_command_hint')
    : 'Run it in the folder with `compose.yaml`.';
  return [
    ...section(message('system_guide_caveats'), caveats(manifest)),
    ...section(message('system_guide_steps_title'), steps(manifest.id)),
    ...section(
      message('system_guide_callback'),
      redirect
        ? [
            `Replace \`${new URL(HOST).host}\` with your own address here and in the steps above.`,
            '',
            '```text',
            `${HOST}/v1/oauth/${manifest.id}/callback`,
            '```',
          ]
        : [],
    ),
    ...section(message('system_guide_scopes'), scopes(manifest)),
    ...section(
      message('system_guide_command'),
      line === null ? [] : [hint, '', '```sh', line, '```'],
    ),
  ].join('\n');
}
