export const MAX_LINE_BYTES = 1024 * 1024;
export const NEWLINE = 0x0a;

export type Exchanged =
  | { readonly kind: 'line'; readonly line: string }
  | { readonly kind: 'not_started' }
  | { readonly kind: 'unknown' };

export type Exchange = (line: string, deadlineMs: number) => Promise<Exchanged>;

export function requestLine(action: string, input: unknown): string {
  return JSON.stringify({ action, input });
}

export function fitsLine(line: string): boolean {
  return Buffer.byteLength(line) <= MAX_LINE_BYTES;
}
