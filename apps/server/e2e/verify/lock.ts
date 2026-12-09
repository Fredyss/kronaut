import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as z from 'zod';
import { isAlive, VERIFY_DIR } from './state.ts';

const Lock = z.object({ pid: z.number().int().positive(), at: z.number() });
type Lock = z.infer<typeof Lock>;

const LOCK_NAME = /^launch-(\d+)\.lock$/;
const lockFile = (dir: string, generation: number) => join(dir, `launch-${generation}.lock`);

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

function generations(dir: string): number[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .map((name) => LOCK_NAME.exec(name)?.[1])
    .filter((n) => n !== undefined)
    .map(Number)
    .sort((a, b) => a - b);
}

function newest(dir: string): { generation: number; text: string | null } {
  const generation = generations(dir).at(-1) ?? 0;
  return { generation, text: generation === 0 ? null : readLock(lockFile(dir, generation)) };
}

export function heldLaunch(dir = VERIFY_DIR): Lock | null {
  return lockHeld(newest(dir).text, isAlive);
}

export type Claim = { readonly claimed: true } | { readonly claimed: false; readonly by: string };

export function claimLaunch(pid: number, nowMs: number, dir = VERIFY_DIR): Claim {
  mkdirSync(dir, { recursive: true });
  const { generation, text } = newest(dir);
  const held = lockHeld(text, isAlive);
  if (held !== null) return { claimed: false, by: `pid ${held.pid}` };
  return takeOver(pid, nowMs, dir, generation);
}

export function takeOver(pid: number, nowMs: number, dir: string, observed: number): Claim {
  const next = lockFile(dir, observed + 1);
  try {
    writeFileSync(next, JSON.stringify({ pid, at: nowMs }), { flag: 'wx' });
  } catch {
    const winner = parseLock(readLock(next));
    return { claimed: false, by: winner === null ? 'another launch' : `pid ${winner.pid}` };
  }
  for (const old of generations(dir)) {
    if (old <= observed) rmSync(lockFile(dir, old), { force: true, recursive: true });
  }
  return { claimed: true };
}

export function releaseLaunch(pid: number, dir = VERIFY_DIR): void {
  for (const generation of generations(dir)) {
    const file = lockFile(dir, generation);
    if (parseLock(readLock(file))?.pid === pid) rmSync(file, { force: true });
  }
}

export function dropLaunchLock(dir = VERIFY_DIR): void {
  for (const generation of generations(dir)) {
    rmSync(lockFile(dir, generation), { force: true, recursive: true });
  }
}
