// A `/` after `)` or a postfix `!` is read as division; a regex there is the accepted miss.
const REGEX_AFTER =
  /(?:^|[(,=:[&|?{};+\-*%<>~^]|(?<![\w)\]])!|\b(?:return|typeof|case|in|of|delete|void|throw|new|yield|await|else|do))\s*$/;
const LOOKBEHIND_CHARS = 40;

function blank(out: string[], from: number, to: number): void {
  for (let i = from; i < to; i += 1) {
    if (out[i] !== '\n') out[i] = ' ';
  }
}

function found(index: number, length: number, total: number): number {
  return index === -1 ? total : index + length;
}

function stringEnd(source: string, start: number): number {
  const quote = source[start];
  for (let i = start + 1; i < source.length; i += 1) {
    if (source[i] === '\\') i += 1;
    else if (source[i] === quote || source[i] === '\n') return i + 1;
  }
  return source.length;
}

function regexEnd(source: string, start: number): number {
  let inClass = false;
  for (let i = start + 1; i < source.length && source[i] !== '\n'; i += 1) {
    const char = source[i];
    if (char === '\\') i += 1;
    else if (char === '[') inClass = true;
    else if (char === ']') inClass = false;
    else if (char === '/' && !inClass) return i + 1;
  }
  return found(source.indexOf('\n', start), 0, source.length);
}

function templateEnd(source: string, out: string[], start: number): number {
  let i = start + 1;
  while (i < source.length) {
    if (source[i] === '`') return i + 1;
    if (source[i] === '$' && source[i + 1] === '{') {
      i = maskFrom(source, out, i + 2, true) + 1;
      continue;
    }
    blank(out, i, source[i] === '\\' ? i + 2 : i + 1);
    i += source[i] === '\\' ? 2 : 1;
  }
  return source.length;
}

function isRegexStart(out: string[], i: number): boolean {
  return REGEX_AFTER.test(out.slice(Math.max(0, i - LOOKBEHIND_CHARS), i).join(''));
}

function literalEnd(source: string, out: string[], i: number): number {
  const char = source[i];
  const next = source[i + 1];
  if (char === '/' && next === '/') return found(source.indexOf('\n', i), 0, source.length);
  if (char === '/' && next === '*') return found(source.indexOf('*/', i + 2), 2, source.length);
  if (char === "'" || char === '"') return stringEnd(source, i);
  if (char === '`') return templateEnd(source, out, i);
  return char === '/' && isRegexStart(out, i) ? regexEnd(source, i) : -1;
}

function maskLiteral(source: string, out: string[], i: number): number {
  const end = literalEnd(source, out, i);
  if (end === -1 || source[i] === '`') return end;
  const comment = source[i] === '/' && (source[i + 1] === '/' || source[i + 1] === '*');
  blank(out, comment ? i : i + 1, comment ? end : end - 1);
  return end;
}

function braceDelta(char: string | undefined): number {
  if (char === '{') return 1;
  return char === '}' ? -1 : 0;
}

function maskFrom(source: string, out: string[], start: number, untilBrace: boolean): number {
  let depth = 0;
  let i = start;
  while (i < source.length) {
    if (untilBrace && source[i] === '}' && depth === 0) return i;
    depth += braceDelta(source[i]);
    const end = maskLiteral(source, out, i);
    i = end === -1 ? i + 1 : end;
  }
  return source.length;
}

export function maskCode(source: string): string {
  const out = source.split('');
  maskFrom(source, out, 0, false);
  return out.join('');
}
