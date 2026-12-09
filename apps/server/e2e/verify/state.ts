import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as z from 'zod';

export const VERIFY_DIR = resolve(import.meta.dirname, '../../../../.verify');
export const EVIDENCE_DIR = join(VERIFY_DIR, 'evidence');
export const AUTH_FILE = join(VERIFY_DIR, 'owner.json');
const STATE_FILE = join(VERIFY_DIR, 'state.json');

const State = z.object({
  pid: z.number().int().positive(),
  baseUrl: z.url(),
  startedAt: z.string(),
});
export type State = z.infer<typeof State>;

export type StateRead =
  | { readonly kind: 'none' }
  | { readonly kind: 'broken'; readonly reason: string }
  | { readonly kind: 'stale'; readonly state: State }
  | { readonly kind: 'running'; readonly state: State };

export function parseState(text: string | null, isAlive: (pid: number) => boolean): StateRead {
  if (text === null) return { kind: 'none' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { kind: 'broken', reason: 'state.json is not JSON' };
  }
  const parsed = State.safeParse(json);
  if (!parsed.success) return { kind: 'broken', reason: z.prettifyError(parsed.error) };
  return isAlive(parsed.data.pid)
    ? { kind: 'running', state: parsed.data }
    : { kind: 'stale', state: parsed.data };
}

export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function readState(): StateRead {
  let text: string | null;
  try {
    text = readFileSync(STATE_FILE, 'utf8');
  } catch {
    text = null;
  }
  return parseState(text, isAlive);
}

export function writeState(state: State): void {
  mkdirSync(VERIFY_DIR, { recursive: true });
  writeFileSync(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`);
}

export function clearState(): void {
  rmSync(STATE_FILE, { force: true });
  rmSync(AUTH_FILE, { force: true });
}
