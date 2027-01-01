import type { CliMessages } from '@kronaut/i18n/cli';
import { backupCommand, exportCommand, importCommand } from './actors/cli/backup-command.ts';
import { brokerReviewCommand } from './actors/cli/broker-review-command.ts';
import { channelCommand } from './actors/cli/channel-command.ts';
import { locale, logger, messages, stderrLogger } from './actors/cli/context.ts';
import { deletionsCommand } from './actors/cli/deletions/command.ts';
import { CommandError, UsageError } from './actors/cli/errors.ts';
import {
  migrateCommand,
  releaseCommand,
  restoreCompleteCommand,
} from './actors/cli/instance-command.ts';
import { providerAppCommand } from './actors/cli/provider-apps-command.ts';
import { userCommand } from './actors/cli/users-command.ts';
import { workspaceCommand } from './actors/cli/workspace-command.ts';
import { ConfigError } from './base/config/env.ts';
import {
  type RegistrationShape,
  registerArgs,
  registrations,
  type StdinShape,
} from './base/providers/registration.ts';

const REGISTER_LINE_WIDTH = 74;

function stdinNote(m: CliMessages, stdin: StdinShape): string | null {
  switch (stdin.length) {
    case 0:
      return null;
    case 1:
      switch (stdin[0].secret) {
        case 'app_secret':
          return m.usage_app_secret_stdin({});
        case 'client_secret':
          return m.usage_client_secret_stdin({});
        default: {
          const unreachable: never = stdin[0];
          return unreachable;
        }
      }
    case 2:
      return m.usage_bot_token_stdin({});
    default: {
      const unreachable: never = stdin;
      return unreachable;
    }
  }
}

function registerUsageLine(m: CliMessages, provider: string, shape: RegistrationShape): string {
  const line = `  kronaut ${registerArgs(provider, shape)}`;
  const note = stdinNote(m, shape.stdin);
  return note === null ? line : `${line.padEnd(REGISTER_LINE_WIDTH)} (${note})`;
}

function usage(m: CliMessages): string {
  return [
    m.usage_title({}),
    '  kronaut migrate',
    '  kronaut user create --owner --email <email> --name <name> --workspace <name> --timezone <tz> [--slug <slug>] [--locale <en|sk|cs>]',
    '  kronaut user reset-password <email>',
    '  kronaut user clear-second-factor <email>',
    '  kronaut user second-factor-link <email>',
    '  kronaut user second-factor-missing',
    '  kronaut workspace delete <workspace-id> [--yes]',
    '  kronaut workspace undo-deletion <workspace-id> [--yes]',
    '  kronaut channel delete-data <workspace-id> <channel-id> [--yes]',
    '  kronaut deletions list [--since <date>] [--file <deletions.jsonl>]',
    '  kronaut broker-review',
    '  kronaut restore-complete',
    '  kronaut release',
    '  kronaut export --out <file>',
    '  kronaut import <file> --identity <file> [--skip-damaged-media]',
    '  kronaut backup run --dir <dir>',
    '  kronaut backup schedule --dir <dir>',
    ...registrations().map(([provider, shape]) => registerUsageLine(m, provider, shape)),
    `${'  kronaut provider-app replace-secret <provider> [--client-id <client id>]'.padEnd(REGISTER_LINE_WIDTH)} (${m.usage_replace_secret_stdin({})})`,
    '  kronaut provider-app remove <provider> [--client-id <client id>]',
    '  kronaut provider-app key create <app-id>',
    '  kronaut provider-app key activate <app-id> <kid>',
    '  kronaut provider-app key delete <app-id> <kid>',
    '  kronaut provider-app key list <app-id>',
    '  kronaut provider-app review <provider> <unknown|development|in_review|approved|limited>',
  ].join('\n');
}

async function run(argv: readonly string[]): Promise<void> {
  const [command, ...rest] = argv;
  switch (command) {
    case 'migrate':
      await migrateCommand(rest);
      return;
    case 'user':
      await userCommand(rest);
      return;
    case 'workspace':
      await workspaceCommand(rest);
      return;
    case 'channel':
      await channelCommand(rest);
      return;
    case 'deletions':
      await deletionsCommand(rest);
      return;
    case 'broker-review':
      await brokerReviewCommand(rest);
      return;
    case 'restore-complete':
      await restoreCompleteCommand(rest);
      return;
    case 'release':
      await releaseCommand(rest);
      return;
    case 'export':
      await exportCommand(rest);
      return;
    case 'import':
      await importCommand(rest);
      return;
    case 'backup':
      await backupCommand(rest);
      return;
    case 'provider-app':
      await providerAppCommand(rest);
      return;
    default:
      throw new UsageError((m) => m.unknown_command({}));
  }
}

function isParseArgsError(err: unknown): err is Error {
  if (!(err instanceof Error)) return false;
  const { code } = err as Error & { code?: unknown };
  return typeof code === 'string' && code.startsWith('ERR_PARSE_ARGS_');
}

function fail(text: string, code: number): void {
  process.stderr.write(`${text}\n`);
  process.exitCode = code;
}

const argv = process.argv.slice(2);
const log = argv[0] === 'migrate' ? logger : stderrLogger;
try {
  await run(argv);
} catch (err) {
  if (err instanceof UsageError) {
    fail(`${err.text(messages, locale)}\n${usage(messages)}`, 2);
  } else if (isParseArgsError(err)) {
    fail(`${err.message}\n${usage(messages)}`, 2);
  } else if (err instanceof CommandError) {
    fail(err.text(messages, locale), 1);
  } else if (err instanceof ConfigError) {
    fail(`${messages.config_error({})}: ${err.message}`, 1);
  } else {
    log.fatal({ err }, `${argv[0] ?? 'command'} failed`);
    process.exitCode = 1;
  }
}
