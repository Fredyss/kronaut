import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as z from 'zod';
import { isAlive, VERIFY_DIR } from './state.ts';

const LOCK_FILE = join(VERIFY_DIR, 'launch.lock');

const Lock = z.object({ pid: z.number().int().positive(), at: z.number() });
type Lock = z.infer<typeof Lock>;

function parseLock(text: string | null): Lock | null {
  if (text === null) return null;
  try {
    const parsed = Lock.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function lockHeld(text: string | null, alive: (pid: number) => boolean): Lock | null {
  const lock = parseLock(text);
  return lock !== null && alive(lock.pid) ? lock : null;
}

function readLock(file: string): string | null {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

export function heldLaunch(file = LOCK_FILE): Lock | null {
  return lockHeld(readLock(file), isAlive);
}

export type Claim = { readonly claimed: true } | { readonly claimed: false; readonly by: string };

export function claimLaunch(pid: number, nowMs: number, file = LOCK_FILE): Claim {
  mkdirSync(dirname(file), { recursive: true });
  const text = readLock(file);
  const held = lockHeld(text, isAlive);
  if (held !== null) return { claimed: false, by: `pid ${held.pid}` };
  if (text !== null) rmSync(file, { force: true });
  try {
    writeFileSync(file, JSON.stringify({ pid, at: nowMs }), { flag: 'wx' });
    return { claimed: true };
  } catch {
    const winner = parseLock(readLock(file));
    return { claimed: false, by: winner === null ? 'another launch' : `pid ${winner.pid}` };
  }
}

export function releaseLaunch(pid: number, file = LOCK_FILE): void {
  const lock = parseLock(readLock(file));
  if (lock === null || lock.pid === pid) rmSync(file, { force: true });
}

export function dropLaunchLock(file = LOCK_FILE): void {
  rmSync(file, { force: true });
}
