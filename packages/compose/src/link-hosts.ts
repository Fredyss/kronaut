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
const PORT = /:\d*$/;
const HOST_RUN = /[\p{L}\p{M}\p{N}_.\u{3002}\u{FF0E}\u{FF61}-]+/gu;
const STARTS_LATIN_LIKE = new RegExp(`^[${TWIN_SCRIPTS}\\d]`, 'u');
const DOT = /[.\u{3002}\u{FF0E}\u{FF61}]/u;
const IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const MASKED =
  /\[((?:\\[\s\S]|[^[\]\\]|\[(?:\\[\s\S]|[^[\]\\]){0,100}\](?!\()){1,500})\]\(\s{0,5}<?(https?:\/\/[^\s)>]+)/giu;
const ESCAPED = /\\([!-/:-@[-`{-~])/g;
const IGNORED = /(?![\t-\r\u{85}])[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;
const IP_HOST = /^(?:\d+\.\d+\.\d+\.\d+|\[.*\])$/;
const LABEL_MAX = 63;
const TYPED_MAX = 253;

const TWIN_LETTERS = ['Latn', 'Cyrl', 'Grek', 'Armn', 'Cher', 'Copt', 'Lisu'].map(
  (script) => new RegExp(String.raw`\p{sc=${script}}`, 'u'),
);
const RARE_LETTER = /[\p{sc=Cher}\p{sc=Copt}\p{sc=Lisu}]/u;
const PHONETIC = /[\u{0250}-\u{02AF}\u{1D00}-\u{1DBF}\u{A720}-\u{A7FF}\u{AB30}-\u{AB6F}]/u;
const NOT_IN_LABEL = /[^\p{L}\p{M}\p{N}_-]/u;
const LATIN_TWINS = /^[аеорсухіјѕԁһӏԛԝгпкмтвнοανρτικυεօոսհյցքզ\d-]+$/u;
const WRITTEN_TWINS =
  /^[аеорсухіјѕԁһӏԛԝгпкмтвнοανρτικυεօոսհյցքզАВСЕНІЈКМОРЅТУХԚԜҺӀΑΒΕΖΗΙΚΜΝΟΡΤΥΧՕՍ\d-]+$/u;
const DOTLESS_I_TLDS = new Set(['tr', 'az']);

function isLookalike(written: string, tld: string): boolean {
  const label = written.toLowerCase();
  if (NOT_IN_LABEL.test(label) || PHONETIC.test(label)) return true;
  if (label.normalize('NFKC') !== label) return true;
  if (label.includes('ı') && !DOTLESS_I_TLDS.has(tld)) return true;
  if (TWIN_LETTERS.filter((letter) => letter.test(label)).length > 1) return true;
  if (!/^[a-z0-9-]+$/.test(tld) || /^[\d-]+$/.test(label)) return false;
  return RARE_LETTER.test(label) || LATIN_TWINS.test(label) || WRITTEN_TWINS.test(written);
}

function hostReasons(written: string): LinkReason[] {
  const labels = written.split('.').filter((label) => label !== '');
  const tld = (labels.at(-1) ?? '').toLowerCase();
  const reasons: LinkReason[] = [];
  if (labels.some((label) => isLookalike(label, tld))) reasons.push('lookalike');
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

// Browsers skip extra slashes after the scheme, and networks end a link before an @ that no host follows, so both work although they are written wrong.
function readUrl(url: string): LinkHost {
  const { authority } = splitUrl(url);
  const named = authority.replace(NO_HOST, '');
  const link = readAuthority(named);
  if (named === authority && !EXTRA_SLASHES.test(url.replace(SCHEME, ''))) return link;
  return { ...link, reasons: [...new Set([...link.reasons, 'malformed' as const])] };
}

// Some networks link everything up to the next space, so the host can go on past the character where the sentence seems to.
function widestHost(url: string): string[] {
  const body = url.replace(SCHEME, '').replace(EXTRA_SLASHES, '');
  const whole = trimSentence(body.slice(0, cutAt(body, /[/\\?#]/)));
  return endsInTld(resolve(whole) ?? '') ? [whole] : [];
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

// Networks disagree on whether an invisible character or a change of script ends a link, so hosts are read both ways.
function bareHosts(text: string): string[] {
  const readings = [text.replace(IGNORED, ''), text.replace(IGNORED, ' ')];
  return [...new Set(readings)].flatMap((reading) => [
    ...hostsInWords(reading.replace(SCRIPT_CHANGE, ' ')),
    ...hostsInWords(reading).filter((host) => STARTS_LATIN_LIKE.test(host)),
    ...hostsLinkedByX(reading),
  ]);
}

function withoutWww(host: string): string {
  return host.replace(/^www\./, '');
}

// The two readings of a host that changes script share its end, so either may be the one the label means.
function isOtherReading(a: string, b: string): boolean {
  const end = (host: string) => host.replace(SCRIPT_CHANGE, ' ').split(' ').at(-1);
  return end(a) === b || end(b) === a;
}

function maskedHosts(text: string): LinkHost[] {
  return [...text.matchAll(MASKED)].flatMap(([, label = '', url = '']) => {
    const target = readUrl(url);
    const name = ({ typed, host }: LinkHost) => withoutWww(typed ?? host);
    const differs = plainHosts(label.replace(ESCAPED, '$1')).some(
      (shown) =>
        withoutWww(shown.host) !== withoutWww(target.host) &&
        !isOtherReading(name(shown), name(target)),
    );
    return differs ? [{ ...target, reasons: ['masked' as const] }] : [];
  });
}

function plainHosts(text: string): LinkHost[] {
  const found: LinkHost[] = [];
  const wide: string[] = [];
  const rest = text.replace(SCHEME_URL, (url) => {
    const { authority, leftover } = splitUrl(url);
    if (authority.replace(NO_HOST, '') !== '') found.push(readUrl(url));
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
