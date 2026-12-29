const SUMMARY_MAX = 500;
const TITLE_MAX = 5000;
const ELLIPSIS = '…';
const MARKS = /\p{M}+/gu;
const MARKS_MAX = 30;

const NAMED: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  bull: '•',
  middot: '·',
  copy: '©',
  reg: '®',
  trade: '™',
  euro: '€',
};

const ENTITY = /&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]{2,8});/g;
const OPENING = /<(?:!--|(script|style)\b|\/?[a-z])/gi;
const COMMENT_END = '-->';
const HIDDEN_END: Readonly<Record<string, RegExp>> = {
  script: /<\/script\s*>/gi,
  style: /<\/style\s*>/gi,
};

function codePoint(value: number): string {
  const valid = value > 0 && value <= 0x10ffff && (value < 0xd800 || value > 0xdfff);
  return valid ? String.fromCodePoint(value) : '�';
}

function decodeEntity(match: string, body: string): string {
  if (body.startsWith('#x') || body.startsWith('#X')) {
    return codePoint(Number.parseInt(body.slice(2), 16));
  }
  if (body.startsWith('#')) return codePoint(Number.parseInt(body.slice(1), 10));
  return NAMED[body] ?? match;
}

export function decodeEntities(text: string): string {
  return text.replace(ENTITY, decodeEntity);
}

type FindEnd = (html: string, from: number) => number;

// A search that found nothing is never repeated, so many unclosed tags can't each read to the end.
function searchedOnce(find: FindEnd): FindEnd {
  let missing = false;
  return (html, from) => {
    if (missing) return -1;
    const end = find(html, from);
    missing = end === -1;
    return end;
  };
}

function endOf(text: string): FindEnd {
  return searchedOnce((html, from) => {
    const at = html.indexOf(text, from);
    return at === -1 ? -1 : at + text.length;
  });
}

function endMatching(pattern: RegExp): FindEnd {
  return searchedOnce((html, from) => {
    const end = new RegExp(pattern);
    end.lastIndex = from;
    return end.test(html) ? end.lastIndex : -1;
  });
}

function markupEnd(): (html: string, opening: RegExpExecArray) => number {
  const comment = endOf(COMMENT_END);
  const tag = endOf('>');
  const hidden = new Map(
    Object.entries(HIDDEN_END).map(([name, pattern]) => [name, endMatching(pattern)]),
  );
  return (html, opening) => {
    const from = opening.index + opening[0].length;
    if (opening[0] === '<!--') return comment(html, from);
    const tagEnd = tag(html, from);
    const closing = hidden.get(opening[1]?.toLowerCase() ?? '');
    if (tagEnd === -1 || closing === undefined) return tagEnd;
    return Math.max(tagEnd, closing(html, tagEnd));
  };
}

function withoutMarkup(html: string): string {
  const opening = new RegExp(OPENING);
  const endAfter = markupEnd();
  const kept: string[] = [];
  let at = 0;
  for (let found = opening.exec(html); found !== null; found = opening.exec(html)) {
    const end = endAfter(html, found);
    if (end === -1) continue;
    kept.push(html.slice(at, found.index));
    at = end;
    opening.lastIndex = end;
  }
  kept.push(html.slice(at));
  return kept.join(' ');
}

// Normalizing takes quadratic time in the length of a run of combining marks; no language writes such a run.
function shortenMarks(run: string): string {
  return run.length <= MARKS_MAX ? run : [...run].slice(0, MARKS_MAX).join('');
}

export function htmlToText(html: string): string {
  const text = decodeEntities(withoutMarkup(html)).replace(/\s+/g, ' ').trim();
  return text.replace(MARKS, shortenMarks);
}

function cutText(text: string, max: number): string {
  const chars = [...text];
  if (chars.length <= max) return text;
  const keep = max - ELLIPSIS.length;
  const head = chars.slice(0, keep).join('');
  const space = /\s/.test(chars[keep] ?? '') ? head.length : head.search(/\s\S*$/);
  const cut = space > 0 ? head.slice(0, space) : head;
  return `${cut.trimEnd()}${ELLIPSIS}`;
}

export function cutSummary(text: string): string {
  return cutText(text, SUMMARY_MAX);
}

export function cutTitle(text: string): string {
  return cutText(text, TITLE_MAX);
}
