import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', '..');
const CLI_PATH = join(SRC, 'cli.ts');

const EN_USAGE = `usage:
  kronaut migrate
  kronaut user create --owner --email <email> --name <name> --workspace <name> --timezone <tz> [--slug <slug>] [--locale <en|sk|cs>]
  kronaut user reset-password <email>
  kronaut user clear-second-factor <email>
  kronaut user second-factor-link <email>
  kronaut user second-factor-missing
  kronaut workspace delete <workspace-id> [--yes]
  kronaut workspace undo-deletion <workspace-id> [--yes]
  kronaut deletions list [--since <date>] [--file <deletions.jsonl>]
  kronaut restore-complete
  kronaut release
  kronaut export --out <file>
  kronaut import <file> --identity <file> [--skip-damaged-media] [--lost-media-key <version>]
  kronaut backup run --dir <dir>
  kronaut backup schedule --dir <dir>
  kronaut media forget-key <version> [--yes]
  kronaut media open <folder> --out <folder>
  kronaut provider-app register bluesky
  kronaut provider-app register discord --client-id <discord client id>    (client secret on stdin)
  kronaut provider-app register discord_bot --client-id <discord client id> (client secret, then bot token, one per line on stdin)
  kronaut provider-app register facebook --client-id <meta app id>         (app secret on stdin)
  kronaut provider-app register instagram --client-id <instagram app id>   (app secret on stdin)
  kronaut provider-app register linkedin --client-id <linkedin client id>  (client secret on stdin)
  kronaut provider-app register pinterest --client-id <pinterest app id>   (client secret on stdin)
  kronaut provider-app register threads --client-id <threads app id>       (app secret on stdin)
  kronaut provider-app register tiktok --client-id <tiktok client key>     (client secret on stdin)
  kronaut provider-app register x_com --client-id <x oauth 2.0 client id>  (client secret on stdin)
  kronaut provider-app register youtube --client-id <google client id>     (client secret on stdin)
  kronaut provider-app replace-secret <provider> [--client-id <client id>] (the same secrets on stdin as for register)
  kronaut provider-app remove <provider> [--client-id <client id>]
  kronaut provider-app key create <app-id>
  kronaut provider-app key activate <app-id> <kid>
  kronaut provider-app key delete <app-id> <kid>
  kronaut provider-app key list <app-id>
  kronaut provider-app review <provider> <unknown|development|in_review|approved|limited>
`;

const SK_USAGE = `použitie:
  kronaut migrate
  kronaut user create --owner --email <email> --name <name> --workspace <name> --timezone <tz> [--slug <slug>] [--locale <en|sk|cs>]
  kronaut user reset-password <email>
  kronaut user clear-second-factor <email>
  kronaut user second-factor-link <email>
  kronaut user second-factor-missing
  kronaut workspace delete <workspace-id> [--yes]
  kronaut workspace undo-deletion <workspace-id> [--yes]
  kronaut deletions list [--since <date>] [--file <deletions.jsonl>]
  kronaut restore-complete
  kronaut release
  kronaut export --out <file>
  kronaut import <file> --identity <file> [--skip-damaged-media] [--lost-media-key <version>]
  kronaut backup run --dir <dir>
  kronaut backup schedule --dir <dir>
  kronaut media forget-key <version> [--yes]
  kronaut media open <folder> --out <folder>
  kronaut provider-app register bluesky
  kronaut provider-app register discord --client-id <discord client id>    (tajný kľúč klienta na stdin)
  kronaut provider-app register discord_bot --client-id <discord client id> (tajný kľúč klienta a pod ním token bota, každý na vlastnom riadku na stdin)
  kronaut provider-app register facebook --client-id <meta app id>         (tajný kľúč aplikácie na stdin)
  kronaut provider-app register instagram --client-id <instagram app id>   (tajný kľúč aplikácie na stdin)
  kronaut provider-app register linkedin --client-id <linkedin client id>  (tajný kľúč klienta na stdin)
  kronaut provider-app register pinterest --client-id <pinterest app id>   (tajný kľúč klienta na stdin)
  kronaut provider-app register threads --client-id <threads app id>       (tajný kľúč aplikácie na stdin)
  kronaut provider-app register tiktok --client-id <tiktok client key>     (tajný kľúč klienta na stdin)
  kronaut provider-app register x_com --client-id <x oauth 2.0 client id>  (tajný kľúč klienta na stdin)
  kronaut provider-app register youtube --client-id <google client id>     (tajný kľúč klienta na stdin)
  kronaut provider-app replace-secret <provider> [--client-id <client id>] (rovnaké tajné kľúče na stdin ako pri register)
  kronaut provider-app remove <provider> [--client-id <client id>]
  kronaut provider-app key create <app-id>
  kronaut provider-app key activate <app-id> <kid>
  kronaut provider-app key delete <app-id> <kid>
  kronaut provider-app key list <app-id>
  kronaut provider-app review <provider> <unknown|development|in_review|approved|limited>
`;

const UNSUPPORTED =
  'only bluesky, discord, discord_bot, facebook, instagram, linkedin, pinterest, threads, tiktok, x_com or youtube can be registered';

interface CliResult {
  readonly code: number;
  readonly stderr: string;
}

function runCli(
  args: readonly string[],
  { lang, stdin }: { lang: string; stdin?: string },
): Promise<CliResult> {
  return new Promise((resolve) => {
    const env = { PATH: process.env.PATH ?? '', LANG: lang };
    const child = execFile(process.execPath, [CLI_PATH, ...args], { env }, (err, _out, stderr) => {
      const code = err === null ? 0 : typeof err.code === 'number' ? err.code : -1;
      resolve({ code, stderr });
    });
    if (stdin !== undefined) child.stdin?.write(stdin);
    child.stdin?.end();
  });
}

describe('CLI usage', () => {
  it('prints the unknown command error and the usage in English under LANG=C', async () => {
    await expect(runCli(['nope'], { lang: 'C' })).resolves.toEqual({
      code: 2,
      stderr: `unknown command\n${EN_USAGE}`,
    });
  });

  it('prints the usage error in Slovak under LANG=sk_SK.UTF-8', async () => {
    await expect(runCli(['nope'], { lang: 'sk_SK.UTF-8' })).resolves.toEqual({
      code: 2,
      stderr: `neznámy príkaz\n${SK_USAGE}`,
    });
  });

  it('builds the register lines from the declaration, not per provider', async () => {
    for (const file of [CLI_PATH, join(SRC, 'actors', 'cli', 'provider-apps-command.ts')]) {
      const source = await readFile(file, 'utf8');
      expect(source.includes('discord_bot'), file).toBe(false);
      expect(source.match(/provider-app register [a-z]\w*/g), file).toBeNull();
    }
  });
});

describe('provider-app register errors', () => {
  it.each([
    [
      'bluesky with a client id',
      ['bluesky', '--client-id', '1'],
      '',
      'bluesky takes no --client-id',
    ],
    ['x_com without a client id', ['x_com'], '', '--client-id <x_com app id> is required'],
    [
      'x_com with an invalid client id',
      ['x_com', '--client-id', 'bad id'],
      '',
      '--client-id <x_com app id> is required',
    ],
    [
      'instagram with empty stdin',
      ['instagram', '--client-id', '123'],
      '',
      'the app secret on stdin is empty',
    ],
    [
      'x_com with a two-line secret',
      ['x_com', '--client-id', 'abc'],
      'first\nsecond\n',
      'the app secret on stdin must be one line',
    ],
    [
      'discord_bot with one stdin line',
      ['discord_bot', '--client-id', '123456789012345678'],
      'only-the-client-secret\n',
      'pipe the client secret and the bot token on stdin, one per line',
    ],
    ['mastodon', ['mastodon'], '', UNSUPPORTED],
    ['an unknown provider with a client id', ['nope', '--client-id', '1'], '', UNSUPPORTED],
  ])('rejects %s', async (_name, args, stdin, message) => {
    await expect(
      runCli(['provider-app', 'register', ...args], { lang: 'C', stdin }),
    ).resolves.toEqual({ code: 2, stderr: `${message}\n${EN_USAGE}` });
  });
});

describe('provider-app remove errors', () => {
  it.each([
    ['no provider', [], 'expected one provider'],
    ['two providers', ['x_com', 'instagram'], 'expected one provider'],
    ['an unknown provider', ['nope'], UNSUPPORTED],
  ])('rejects %s', async (_name, args, message) => {
    await expect(
      runCli(['provider-app', 'remove', ...args], { lang: 'C', stdin: '' }),
    ).resolves.toEqual({ code: 2, stderr: `${message}\n${EN_USAGE}` });
  });
});

describe('provider-app replace-secret errors', () => {
  it.each([
    ['no provider', [], '', 'expected one provider'],
    ['two providers', ['x_com', 'instagram'], '', 'expected one provider'],
    ['bluesky, which has no secret', ['bluesky'], '', 'a bluesky app has no secret to replace'],
    ['an unknown provider', ['nope'], '', UNSUPPORTED],
    ['an empty stdin', ['x_com'], '', 'the app secret on stdin is empty'],
    [
      'discord_bot with one stdin line',
      ['discord_bot'],
      'only-the-client-secret\n',
      'pipe the client secret and the bot token on stdin, one per line',
    ],
  ])('rejects %s', async (_name, args, stdin, message) => {
    await expect(
      runCli(['provider-app', 'replace-secret', ...args], { lang: 'C', stdin }),
    ).resolves.toEqual({ code: 2, stderr: `${message}\n${EN_USAGE}` });
  });
});
