type Mode = 'code' | 'line' | 'block' | "'" | '"' | '`';

const QUOTES = new Set(["'", '"', '`']);

function opening(char: string, next: string): Mode {
  if (char === '/' && next === '/') return 'line';
  if (char === '/' && next === '*') return 'block';
  return QUOTES.has(char) ? (char as Mode) : 'code';
}

function found(index: number, length: number, total: number): number {
  return index === -1 ? total : index + length;
}

function segmentEnd(source: string, start: number, mode: Mode): number {
  if (mode === 'line') return found(source.indexOf('\n', start), 0, source.length);
  if (mode === 'block') return found(source.indexOf('*/', start + 2), 2, source.length);
  for (let i = start + 1; i < source.length; i += 1) {
    if (source[i] === '\\') i += 1;
    else if (source[i] === mode) return i + 1;
  }
  return source.length;
}

function blank(out: string[], from: number, to: number): void {
  for (let i = from; i < to; i += 1) {
    if (out[i] !== '\n') out[i] = ' ';
  }
}

export function maskCode(source: string): string {
  const out = source.split('');
  let i = 0;
  while (i < source.length) {
    const mode = opening(source[i] ?? '', source[i + 1] ?? '');
    if (mode === 'code') {
      i += 1;
      continue;
    }
    const end = segmentEnd(source, i, mode);
    const comment = mode === 'line' || mode === 'block';
    blank(out, comment ? i : i + 1, comment ? end : end - 1);
    i = end;
  }
  return out.join('');
}
