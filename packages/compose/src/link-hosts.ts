import { extractXUrls, hasKnownTld } from './count-x.ts';

export const LINK_REASONS = [
  'credentials',
  'ip_address',
  'lookalike',
  'encoded',
  'masked',
  'malformed',
] as const;

export type LinkReason = (typeof LINK_REASONS)[number];

export interface LinkHost {
  readonly host: string;
  readonly typed: string | null;
  readonly reasons: LinkReason[];
}

interface UrlParts {
  readonly authority: string;
  readonly leftover: string;
}

const SCHEME_URL = /https?:\/\/(?:(?!https?:\/\/)[^\s<>"`])*/giu;
const SCHEME = /^https?:\/\//i;
const AUTHORITY = /^(?:\[[\da-f:.]*\](?::\d*)?|[^/?#[\]]*)/i;
const AFTER_HOST = /[,;()'*!{}|$&+=]/;
const TEXT_AGAIN =
  /(?![\p{ASCII}])[\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Pd}\u{2026}\u{3001}\u{3002}\u{FF01}\u{FF0C}\u{FF1A}\u{FF1B}\u{FF1F}\p{Extended_Pictographic}\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u;
const SENTENCE_END = '.,;:!?';
const PORT = /:\d*$/;
const HOST_RUN = /[\p{L}\p{M}\p{N}_.\u{3002}\u{FF0E}\u{FF61}-]+/gu;
const DOT = /[.\u{3002}\u{FF0E}\u{FF61}]/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const MASKED = /\[([^[\]\n]{1,500})\]\(\s{0,5}<?(https?:\/\/[^\s)>]+)/giu;
const IGNORED = /[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;
const IP_HOST = /^(?:\d+\.\d+\.\d+\.\d+|\[.*\])$/;
const LABEL_MAX = 63;
const TYPED_MAX = 253;

const FOREIGN_LETTER = /[\p{sc=Cyrl}\p{sc=Grek}\p{sc=Armn}\p{sc=Cher}]/u;
const PHONETIC = /[\u{0250}-\u{02AF}\u{1D00}-\u{1DBF}\u{A720}-\u{A7FF}\u{AB30}-\u{AB6F}]/u;
const NOT_IN_LABEL = /[^\p{L}\p{M}\p{N}_-]/u;
const LATIN_TWINS = /^[аеорсухіјѕԁһӏԛԝгпкмтвнοανρτικυε\d-]+$/u;

function isLookalike(label: string, asciiTld: boolean): boolean {
  if (NOT_IN_LABEL.test(label) || PHONETIC.test(label)) return true;
  if (label.normalize('NFKC') !== label) return true;
  if (!FOREIGN_LETTER.test(label)) return false;
  return /\p{sc=Latn}/u.test(label) || (asciiTld && LATIN_TWINS.test(label));
}

function hostReasons(typed: string): LinkReason[] {
  const labels = typed.split('.').filter((label) => label !== '');
  const asciiTld = /^[a-z0-9-]+$/.test(labels.at(-1) ?? '');
  const reasons: LinkReason[] = [];
  if (labels.some((label) => isLookalike(label, asciiTld))) reasons.push('lookalike');
  if (labels.some((label) => label.startsWith('xn--'))) reasons.push('encoded');
  return reasons;
}

function resolve(authority: string): string | null {
  try {
    return new URL(`http://${authority}`).hostname.replace(/\.$/, '');
  } catch {
    return null;
  }
}

function clean(host: string): string {
  return host.replace(IGNORED, '').toLowerCase().replace(/\.$/, '').slice(0, TYPED_MAX);
}

function trimSentence(text: string): string {
  let end = text.length;
  while (end > 0 && SENTENCE_END.includes(text[end - 1] ?? '')) end -= 1;
  return text.slice(0, end);
}

function endsInTld(host: string): boolean {
  const labels = host.split(DOT);
  return labels.length > 1 && hasKnownTld(labels.at(-1) ?? '');
}

function cutAt(text: string, pattern: RegExp): number {
  const at = text.search(pattern);
  return at === -1 ? text.length : at;
}

// A quote, dash or emoji after a finished host is the sentence going on; inside an unfinished one it belongs to the host.
function splitUrl(url: string): UrlParts {
  const body = url.replace(SCHEME, '');
  const whole = AUTHORITY.exec(body)?.[0] ?? '';
  const head = whole.slice(0, cutAt(whole, TEXT_AGAIN));
  if (head !== whole && endsInTld(trimSentence(head))) {
    return { authority: trimSentence(head), leftover: body.slice(head.length) };
  }
  const path = body.slice(whole.length);
  const authority = whole.includes('@') ? whole : whole.slice(0, cutAt(whole, AFTER_HOST));
  return {
    authority: trimSentence(authority),
    leftover: `${whole.slice(authority.length)} ${path.slice(cutAt(path, TEXT_AGAIN))}`,
  };
}

function readAuthority(authority: string): LinkHost {
  const at = authority.lastIndexOf('@');
  const typed = clean(authority.slice(at + 1).replace(PORT, ''));
  const host = resolve(authority);
  if (host === null) return { host: typed, typed: null, reasons: ['malformed'] };
  const reasons: LinkReason[] = [];
  if (at !== -1) reasons.push('credentials');
  if (authority.includes('\\')) reasons.push('malformed');
  if (IP_HOST.test(host)) reasons.push('ip_address');
  else reasons.push(...hostReasons(typed));
  return { host, typed: typed === host ? null : typed, reasons };
}

function tldOf(label: string): string | null {
  const word = label.startsWith('xn--') ? label : label.replace(/[-_].*$/su, '');
  return word !== '' && word.length <= LABEL_MAX && hasKnownTld(word) ? word : null;
}

function hostInLabels(labels: readonly string[]): string | null {
  for (let last = labels.length - 1; last > 0; last -= 1) {
    const tld = tldOf(labels[last] ?? '');
    if (tld === null) continue;
    return `${labels
      .slice(0, last)
      .join('.')
      .replace(/^[-_]+/, '')}.${tld}`;
  }
  return null;
}

function hostsInRun(run: string): string[] {
  const groups: string[][] = [[]];
  for (const label of run.split(DOT)) {
    if (label === '') groups.push([]);
    else groups.at(-1)?.push(label);
  }
  return groups.map(hostInLabels).filter((host) => host !== null);
}

function bareHosts(text: string): string[] {
  const visible = text.replace(IGNORED, '');
  const typed = [...visible.matchAll(HOST_RUN)].flatMap((match) => {
    const [run] = match;
    const before = visible[match.index - 1];
    const after = visible[match.index + run.length];
    if (after === '@' || (before === '@' && after !== '/')) return [];
    if (IPV4.test(run)) return after === '/' ? [run] : [];
    return hostsInRun(run);
  });
  const linkedByX = extractXUrls(visible).map(({ url }) => url.slice(0, cutAt(url, /[/?#:]/)));
  return [...new Set([...typed, ...linkedByX])];
}

function withoutWww(host: string): string {
  return host.replace(/^www\./, '');
}

function maskedHosts(text: string): LinkHost[] {
  return [...text.matchAll(MASKED)].flatMap(([, label = '', url = '']) => {
    const target = readAuthority(splitUrl(url).authority);
    const shown = plainHosts(label).map(({ host }) => withoutWww(host));
    const differs = shown.some((host) => host !== withoutWww(target.host));
    return differs ? [{ ...target, reasons: ['masked' as const] }] : [];
  });
}

function plainHosts(text: string): LinkHost[] {
  const found: string[] = [];
  const rest = text.replace(SCHEME_URL, (url) => {
    const { authority, leftover } = splitUrl(url);
    if (authority !== '') found.push(authority);
    return ` ${leftover} `;
  });
  return [...found, ...bareHosts(rest)].map(readAuthority);
}

export function findHosts(texts: readonly string[]): LinkHost[] {
  const found = new Map<string, LinkHost>();
  for (const link of texts.flatMap((text) => [...plainHosts(text), ...maskedHosts(text)])) {
    const known = found.get(link.host);
    const reasons = new Set([...(known?.reasons ?? []), ...link.reasons]);
    found.set(link.host, {
      host: link.host,
      typed: known?.typed ?? link.typed,
      reasons: LINK_REASONS.filter((reason) => reasons.has(reason)),
    });
  }
  const suspicious = (link: LinkHost) => Number(link.reasons.length > 0);
  return [...found.values()].sort((a, b) => suspicious(b) - suspicious(a));
}
