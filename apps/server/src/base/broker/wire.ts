export const MAX_LINE_BYTES = 1024 * 1024;
export const NEWLINE = 0x0a;
const MAX_DEPTH = 32;
const QUOTE = 0x22;
const BACKSLASH = 0x5c;
const OPENING = new Set([0x5b, 0x7b]);
const CLOSING = new Set([0x5d, 0x7d]);

// JSON.parse takes over 100 ms for 1 MiB of brackets, which a few callers could use to keep the broker busy.
export function nestsTooDeep(json: string): boolean {
  let depth = 0;
  let inString = false;
  for (let at = 0; at < json.length; at++) {
    const code = json.charCodeAt(at);
    if (inString && code === BACKSLASH) at++;
    else if (code === QUOTE) inString = !inString;
    else if (!inString && OPENING.has(code)) depth++;
    else if (!inString && CLOSING.has(code)) depth--;
    if (depth > MAX_DEPTH) return true;
  }
  return false;
}

export type Exchanged =
  | { readonly kind: 'line'; readonly line: string }
  | { readonly kind: 'not_started' }
  | { readonly kind: 'unknown' };

// `gone` lets a caller hang up before the deadline.
export type Exchange = (line: string, deadlineMs: number, gone?: AbortSignal) => Promise<Exchanged>;

export function requestLine(action: string, input: unknown): string {
  return JSON.stringify({ action, input });
}

export function fitsLine(line: string): boolean {
  return Buffer.byteLength(line) <= MAX_LINE_BYTES;
}
