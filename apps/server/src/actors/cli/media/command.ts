import { parseArgs } from 'node:util';
import { mediaKeysDir } from '../../../base/config/config.ts';
import { messages, stderrLogger, withDatabase } from '../context.ts';
import { UsageError } from '../errors.ts';
import { forgetKey, openFiles, requireLostKey } from './files.ts';

const VERSION = /^[1-9][0-9]{0,8}$/;

export function keyVersionOf(value: string): number {
  if (!VERSION.test(value)) throw new UsageError((m) => m.media_key_version_invalid({}));
  return Number(value);
}

function only(positionals: readonly string[]): string {
  const [value, ...extra] = positionals;
  if (value === undefined || extra.length > 0) {
    throw new UsageError((m) => m.wrong_argument_count({}));
  }
  return value;
}

async function forgetKeyCommand(args: readonly string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: { yes: { type: 'boolean' } },
  });
  const version = keyVersionOf(only(positionals));
  const text = await withDatabase('KRONAUT_OPERATOR_DATABASE_URL', async (db) => {
    const deps = { db, mediaKeysDir: mediaKeysDir(process.env) };
    if (values.yes !== true) {
      await requireLostKey(deps, version);
      return messages.media_key_forget_plan({ version });
    }
    await forgetKey(deps, version);
    return messages.media_key_forget_done({ version });
  });
  process.stdout.write(`${text}\n`);
}

async function openCommand(args: readonly string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: [...args],
    strict: true,
    allowPositionals: true,
    options: { out: { type: 'string' } },
  });
  const from = only(positionals);
  const { out } = values;
  if (out === undefined) throw new UsageError((m) => m.option_required({ option: '--out' }));
  const deps = { mediaKeysDir: mediaKeysDir(process.env), logger: stderrLogger };
  const { files, kept } = await openFiles(deps, from, out);
  process.stdout.write(`${messages.media_open_done({ count: files, out })}\n`);
  if (kept > 0) process.stdout.write(`${messages.media_open_kept({ count: kept })}\n`);
}

export async function mediaCommand(args: readonly string[]): Promise<void> {
  const [sub, ...rest] = args;
  if (sub === 'forget-key') await forgetKeyCommand(rest);
  else if (sub === 'open') await openCommand(rest);
  else throw new UsageError((m) => m.media_mode({}));
}
