import { extractXUrls, hasKnownTld } from './count-x.ts';
import { isLookalike } from './lookalike.ts';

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

const SCHEME_URL = /https?:\/\/(?:(?!https?:\/\/)[^\s<>"])*/giu;
const SCHEME = /^https?:\/\//i;
const EXTRA_SLASHES = /^[/\\]+/;
const AUTHORITY = /^(?:\[[\da-f:.]*\](?::\d*)?|[^/?#[\]]*)/i;
const AFTER_HOST = /[,;()'*!{}|$&+=`]/;
const TWIN_SCRIPTS = String.raw`\p{sc=Latn}\p{sc=Cyrl}\p{sc=Grek}\p{sc=Armn}\p{sc=Cher}\p{sc=Copt}\p{sc=Lisu}`;
const SLASH_TWINS = String.raw`\u{2044}\u{2215}\u{2571}\u{29F8}\u{FF0F}`;
const TEXT_AGAIN = new RegExp(
  String.raw`(?![\p{ASCII}${TWIN_SCRIPTS}${SLASH_TWINS}\p{M}\p{N}\p{Cc}\p{Default_Ignorable_Code_Point}])[^]`,
  'u',
);
const PATH_END = /^[^/?#]|`|(?![\p{ASCII}\p{sc=Latn}\p{sc=Cyrl}\p{M}])[\s\S]/u;
const OTHER_LETTER = `(?![${TWIN_SCRIPTS}])\\p{L}`;
const SCRIPT_CHANGE = new RegExp(
  `(?<=[A-Za-z0-9])(?=${OTHER_LETTER})|(?<=${OTHER_LETTER})(?=[A-Za-z0-9])`,
  'gu',
);
const SENTENCE_END = '.,;:!?\u{3002}\u{FF0E}\u{FF61}';
const NO_HOST = /(?<!@)@+(?::\d*)?$/;
const HOST_NEXT = /^@[\p{L}\p{N}[]/u;
const PATH_NEXT = /^(?:\/|:\d|[?#][\p{L}\p{N}])/u;
const BARE_PORT = /@:\d*(?![\p{L}\p{M}\p{N}_.-])/gu;
const HOST_LAST = /[\p{L}\p{M}\p{N}]/u;
const IPV6 = /\[[\da-f.]*:[\da-f:.]*\]/gi;
const SEPARATOR = /[^\p{L}\p{M}\p{N}.\u{3002}\u{FF0E}\u{FF61}_@:%-]/u;
const PORT = /:\d*$/;
const HOST_RUN = /[\p{L}\p{M}\p{N}_.\u{3002}\u{FF0E}\u{FF61}-]+/gu;
const DOT = /[.\u{3002}\u{FF0E}\u{FF61}]/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const MASKED =
  /\[((?:\\[\s\S]|[^[\]\\]|\[(?:\\[\s\S]|[^[\]\\]){0,100}\](?!\()){1,500})\]\(\s*<?(https?\\?:\\?\/\\?\/[^\s)>]+)/giu;
const ESCAPED_SCHEME = /^(https?)\\?:\\?\/\\?\//i;
const ESCAPED = /\\([!-/:-@[-`{-~])/g;
const IGNORED = /(?![\t-\r\u{85}])[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;
const IP_HOST = /^(?:\d+\.\d+\.\d+\.\d+|\[.*\])$/;
const ASCII_ENDING = /\.(?!xn--)[a-z\d-]+$/;
const LABEL_MAX = 63;
const TYPED_MAX = 253;

function hostReasons(written: string): LinkReason[] {
  const labels = written.split('.').filter((label) => label !== '');
  const tld = (labels.at(-1) ?? '').toLowerCase();
  const reasons: LinkReason[] = [];
  if (labels.some((label, at) => isLookalike(label, tld, at === labels.length - 2)))
    reasons.push('lookalike');
  if (labels.some((label) => label.toLowerCase().startsWith('xn--'))) reasons.push('encoded');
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
  return host
    .replace(IGNORED, '')
    .toLowerCase()
    .replace(/\.$/, '')
    .slice(0, TYPED_MAX)
    .toWellFormed();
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
function hostEnd(rest: string): number {
  const whole = AUTHORITY.exec(rest)?.[0] ?? '';
  const head = whole.slice(0, cutAt(whole, TEXT_AGAIN));
  const host = trimSentence(head).replace(PORT, '');
  if (head !== whole && (IPV4.test(host) || endsInTld(host))) return head.length;
  return cutAt(whole, AFTER_HOST);
}

function splitUrl(url: string): UrlParts {
  const body = url.replace(SCHEME, '').replace(EXTRA_SLASHES, '');
  const from = body.slice(0, cutAt(body, /[/?#]/)).lastIndexOf('@') + 1;
  const end = from + hostEnd(body.slice(from));
  const tail = body.slice(end);
  return {
    authority: trimSentence(body.slice(0, end)),
    leftover: tail.slice(cutAt(tail, PATH_END)),
  };
}

// What stands after the last letter or digit, such as a closing bracket or quote, is the text around the host.
function trimToHost(text: string): string {
  const numeric = [...text.matchAll(IPV6)].at(-1);
  const end = numeric === undefined ? 0 : numeric.index + numeric[0].length;
  const chars = [...text];
  const last = chars.findLastIndex((char) => HOST_LAST.test(char));
  const host = chars.slice(0, last + 1).join('');
  return end > host.length ? text.slice(0, end) : host;
}

function nameBeforeSign(authority: string): string | null {
  return NO_HOST.test(authority) ? trimToHost(authority.replaceAll(BARE_PORT, '@')) : null;
}

// Browsers skip extra slashes after the scheme, and networks end a link before an @ that no host follows, so both work although they are written wrong.
function readUrl(url: string): LinkHost {
  const { authority } = splitUrl(url);
  const named = nameBeforeSign(authority);
  const before = named === null ? authority : splitUrl(named).authority.replace(NO_HOST, '');
  const link = readAuthority(before);
  if (named === null && !EXTRA_SLASHES.test(url.replace(SCHEME, ''))) return link;
  return { ...link, reasons: [...new Set([...link.reasons, 'malformed' as const])] };
}

// Without its bare @, the host can go on past the punctuation that readUrl ends it at.
function readUrlBothWays(url: string): LinkHost[] {
  const link = readUrl(url);
  const named = nameBeforeSign(splitUrl(url).authority);
  const host = named === null ? null : resolve(named);
  if (named === null || host === null) return [link];
  if (!(ASCII_ENDING.test(host) || endsInTld(host))) return [link];
  const whole = readAuthority(named);
  if (whole.host === link.host) return [link];
  return [link, { ...whole, reasons: [...new Set([...whole.reasons, 'malformed' as const])] }];
}

// Some networks link everything up to the next space, so the host can go on past the character where the sentence seems to.
function widestHost(url: string): string[] {
  const body = url.replace(SCHEME, '').replace(EXTRA_SLASHES, '');
  const whole = trimSentence(body.slice(0, cutAt(body, /[/\\?#]/)));
  if (endsInTld(resolve(whole) ?? '')) return [whole];
  const inner = trimToHost(whole);
  const twoHosts = SEPARATOR.test(inner.replace(IGNORED, ''));
  return !twoHosts && endsInTld(resolve(inner) ?? '') ? [inner] : [];
}

function readAuthority(authority: string): LinkHost {
  const at = authority.lastIndexOf('@');
  const written = authority.slice(at + 1).replace(PORT, '');
  const typed = clean(written);
  const host = resolve(authority);
  if (host === null) return { host: typed, typed: null, reasons: ['malformed'] };
  const reasons: LinkReason[] = [];
  if (at !== -1) reasons.push('credentials');
  if (authority.includes('\\')) reasons.push('malformed');
  if (IP_HOST.test(host)) reasons.push('ip_address');
  else reasons.push(...hostReasons(written.replace(IGNORED, '').slice(0, TYPED_MAX)));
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

function hostsInWords(words: string): string[] {
  return [...words.matchAll(HOST_RUN)].flatMap((match) => {
    const [run] = match;
    const end = match.index + run.length;
    const after = words.slice(end, end + 3);
    const opensPath = PATH_NEXT.test(after);
    if (HOST_NEXT.test(after) || (words[match.index - 1] === '@' && !opensPath)) return [];
    if (IPV4.test(run)) return opensPath ? [run] : [];
    return hostsInRun(run);
  });
}

// A name before an @ is not where the link leads.
function hostsLinkedByX(text: string): string[] {
  return extractXUrls(text)
    .filter(({ end }) => !HOST_NEXT.test(text.slice(end, end + 3)))
    .map(({ url }) => url.replace(SCHEME, ''))
    .map((url) => url.slice(0, cutAt(url, /[/?#:]/)));
}

// Networks disagree on whether an invisible character ends a link, so hosts are read both ways.
function bareHosts(text: string): string[] {
  const readings = [text.replace(IGNORED, ''), text.replace(IGNORED, ' ')];
  return [...new Set(readings)].flatMap((reading) => [
    ...hostsInWords(reading.replace(SCRIPT_CHANGE, ' ')),
    ...hostsLinkedByX(reading),
  ]);
}

function withoutWww(host: string): string {
  return host.replace(/^www\./, '');
}

function maskedHosts(text: string): LinkHost[] {
  return [...text.matchAll(MASKED)].flatMap(([, label = '', url = '']) => {
    const raw = url.replace(ESCAPED_SCHEME, '$1://');
    const address = raw.replace(ESCAPED, '$1');
    const shown = plainHosts(label.replace(ESCAPED, '$1')).map(({ host }) => withoutWww(host));
    const targets = [...new Set([address, raw])].flatMap((link) => [
      ...readUrlBothWays(link),
      ...widestHost(link).map(readAuthority),
    ]);
    return targets.flatMap((target): LinkHost[] => {
      const differs = shown.some((host) => host !== withoutWww(target.host));
      if (differs) return [{ ...target, reasons: [...target.reasons, 'masked'] }];
      return address === url ? [] : [target];
    });
  });
}

function plainHosts(text: string): LinkHost[] {
  const found: LinkHost[] = [];
  const wide: string[] = [];
  const rest = text.replace(SCHEME_URL, (url) => {
    const { authority, leftover } = splitUrl(url);
    if (authority.replace(NO_HOST, '') !== '') found.push(...readUrlBothWays(url));
    wide.push(...widestHost(url));
    return ` ${leftover} `;
  });
  const guessed = [...wide, ...bareHosts(rest), ...hostsLinkedByX(text)];
  const bare = guessed.filter((host) => resolve(host) !== null);
  return [...found, ...[...new Set(bare)].map(readAuthority)];
}

export function findHosts(texts: readonly string[]): LinkHost[] {
  const found = new Map<string, LinkHost>();
  for (const link of texts.flatMap((text) => [...plainHosts(text), ...maskedHosts(text)])) {
    if (link.host === '') continue;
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
