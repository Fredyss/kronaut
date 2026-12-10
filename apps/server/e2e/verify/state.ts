import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as z from 'zod';

export const VERIFY_DIR = resolve(import.meta.dirname, '../../../../.verify');
export const EVIDENCE_DIR = join(VERIFY_DIR, 'evidence');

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

function readText(file: string): string | null {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

const stateFile = (dir: string) => join(dir, 'state.json');

export function authFile(pid: number, dir = VERIFY_DIR): string {
  return join(dir, `owner-${pid}.json`);
}

export function readState(dir = VERIFY_DIR): StateRead {
  return parseState(readText(stateFile(dir)), isAlive);
}

export function writeState(state: State, dir = VERIFY_DIR): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(stateFile(dir), `${JSON.stringify(state, null, 2)}\n`);
}

function storedPid(dir: string): number | null {
  const read = parseState(readText(stateFile(dir)), () => false);
  return read.kind === 'stale' ? read.state.pid : null;
}

export function releaseState(pid: number, dir = VERIFY_DIR): void {
  rmSync(authFile(pid, dir), { force: true });
  if (storedPid(dir) === pid) rmSync(stateFile(dir), { force: true });
}

function sessionPids(dir: string): number[] {
  try {
    return readdirSync(dir)
      .map((name) => /^owner-(\d+)\.json$/.exec(name)?.[1])
      .filter((pid) => pid !== undefined)
      .map(Number);
  } catch {
    return [];
  }
}

export function forgetState(dir = VERIFY_DIR, alive = isAlive): void {
  const stored = storedPid(dir);
  for (const pid of sessionPids(dir)) {
    if (pid === stored || !alive(pid)) rmSync(authFile(pid, dir), { force: true });
  }
  rmSync(stateFile(dir), { force: true });
}
