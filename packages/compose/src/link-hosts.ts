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

const SCHEME_URL = /https?:\/\/(?:(?!https?:\/\/)[^\s<>"])*/giu;
const TRAILING = /[.,;:!?'")\]}*]+$/;
const AUTHORITY = /^https?:\/\/([^/?#]*)/i;
const PORT = /:\d*$/;
const BARE_HOST =
  /(?<![\p{L}\p{M}\p{N}_@.-])(?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{M}\p{N}])?\.)+[\p{L}\p{N}-]{2,63}(?![\p{L}\p{M}\p{N}_@-])/gu;
const MASKED = /\[([^\]\n]+)\]\(\s*<?(https?:\/\/[^\s)>]+)/giu;
const IGNORED = /[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;
const IP_HOST = /^(?:\d+\.\d+\.\d+\.\d+|\[.*\])$/;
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

function resolve(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/\.$/, '');
  } catch {
    return null;
  }
}

function clean(host: string): string {
  return host.replace(IGNORED, '').toLowerCase().replace(/\.$/, '').slice(0, TYPED_MAX);
}

function readUrl(url: string): LinkHost {
  const authority = AUTHORITY.exec(url)?.[1] ?? '';
  const at = authority.lastIndexOf('@');
  const typed = clean(authority.slice(at + 1).replace(PORT, ''));
  const host = resolve(url);
  if (host === null) return { host: typed, typed: null, reasons: ['malformed'] };
  const reasons: LinkReason[] = [];
  if (at !== -1) reasons.push('credentials');
  if (authority.includes('\\')) reasons.push('malformed');
  if (IP_HOST.test(host)) reasons.push('ip_address');
  else reasons.push(...hostReasons(typed));
  return { host, typed: typed === host ? null : typed, reasons };
}

function bareHosts(text: string): string[] {
  const matched = [...text.matchAll(BARE_HOST)].map(([host]) => host);
  const linkedByX = extractXUrls(text).map(({ url }) => url.replace(/[/?#:].*$/su, ''));
  return [...new Set([...matched, ...linkedByX])].filter(hasKnownTld);
}

function maskedHosts(text: string): LinkHost[] {
  return [...text.matchAll(MASKED)].flatMap(([, label = '', url = '']) => {
    const target = readUrl(url);
    const shown = [
      ...[...label.matchAll(SCHEME_URL)].map(([inner]) => readUrl(inner).host),
      ...bareHosts(label.replace(SCHEME_URL, ' ')),
    ];
    const differs = shown.some((host) => clean(host) !== target.host);
    return differs ? [{ ...target, reasons: ['masked' as const] }] : [];
  });
}

function hostsIn(text: string): LinkHost[] {
  const urls = [...text.matchAll(SCHEME_URL)]
    .map(([url]) => url.replace(TRAILING, ''))
    .filter((url) => !/^https?:\/*$/i.test(url));
  const rest = text.replace(SCHEME_URL, ' ');
  return [
    ...urls.map(readUrl),
    ...bareHosts(rest).map((host) => readUrl(`http://${host}`)),
    ...maskedHosts(text),
  ];
}

export function findHosts(texts: readonly string[]): LinkHost[] {
  const found = new Map<string, LinkHost>();
  for (const link of texts.flatMap(hostsIn)) {
    const known = found.get(link.host);
    const reasons = new Set([...(known?.reasons ?? []), ...link.reasons]);
    found.set(link.host, {
      host: link.host,
      typed: known?.typed ?? link.typed,
      reasons: LINK_REASONS.filter((reason) => reasons.has(reason)),
    });
  }
  return [...found.values()].sort(
    (a, b) => Number(b.reasons.length > 0) - Number(a.reasons.length > 0),
  );
}
