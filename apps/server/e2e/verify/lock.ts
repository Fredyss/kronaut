import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as z from 'zod';
import { isAlive, VERIFY_DIR } from './state.ts';

const LOCK_FILE = join(VERIFY_DIR, 'launch.lock');
const LOCK_TTL_MS = 5 * 60_000;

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

export function lockHeld(
  text: string | null,
  alive: (pid: number) => boolean,
  nowMs: number,
): Lock | null {
  const lock = parseLock(text);
  if (lock === null) return null;
  return nowMs - lock.at < LOCK_TTL_MS && alive(lock.pid) ? lock : null;
}

function readLock(): string | null {
  try {
    return readFileSync(LOCK_FILE, 'utf8');
  } catch {
    return null;
  }
}

export function heldLaunch(nowMs: number): Lock | null {
  return lockHeld(readLock(), isAlive, nowMs);
}

export function claimLaunch(pid: number, nowMs: number): Lock | null {
  mkdirSync(VERIFY_DIR, { recursive: true });
  const held = heldLaunch(nowMs);
  if (held !== null) return held;
  rmSync(LOCK_FILE, { force: true });
  try {
    writeFileSync(LOCK_FILE, JSON.stringify({ pid, at: nowMs }), { flag: 'wx' });
    return null;
  } catch {
    return parseLock(readLock()) ?? { pid, at: nowMs };
  }
}

export function releaseLaunch(pid: number): void {
  const lock = parseLock(readLock());
  if (lock === null || lock.pid === pid) rmSync(LOCK_FILE, { force: true });
}

export function dropLaunchLock(): void {
  rmSync(LOCK_FILE, { force: true });
}
