import { hasKnownTld } from './count-x.ts';
import { findHosts } from './link-hosts.ts';
import { isSharedHost, isUnder } from './shared-hosts.ts';

export interface KnownReferences {
  readonly texts: readonly string[];
  readonly domains: readonly string[];
  readonly website: string | null;
}

export interface UnknownReferences {
  readonly links: string[];
  readonly contacts: string[];
}

interface Address {
  readonly shown: string;
  readonly key: string;
  readonly host: string;
}

interface Contact {
  readonly shown: string;
  readonly key: string;
}

const SCHEME = /^https?:\/\//i;
const ADDRESS =
  /https?:\/\/(?:(?!https?:\/\/)[^\s<>"])*|(?<![\p{L}\p{N}_@.-])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}\p{N}-]{2,63}(?![\p{L}\p{N}_@-])(?::\d{1,5})?(?:[/?#][^\s<>"]*)?/giu;
// What a reader sees as the end of a link, though a network may take it for a part of it.
const GLUE = /[^\p{L}\p{N}._~:/?#@&+%=-]+/u;
const LINK = /https?:\/\/[\p{L}\p{N}._~:/?#@&+%=-]*/giu;
const TAIL = new Set('.,;:!?\'")]}…');
const INVISIBLE = /(?![\t-\r\u{85}])[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu;
const EMAIL = /(?<![@\p{L}\p{N}._%+'-])[\p{L}\p{N}._%+'-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const MENTION =
  /(?<![\p{L}\p{N}_])@[\p{L}\p{N}_](?:[\p{L}\p{N}_.-]*[\p{L}\p{N}_])?(?:@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)?/gu;
const PHONE =
  /(?<!\p{Nd})\+?\(?\p{Nd}(?:[ \t()./*_|\u{B7}\u{2022}\u{2010}-\u{2015}-]{0,3}\p{Nd}){6,16}(?!\p{Nd})/gu;
const DAY = String.raw`(?:0?[1-9]|[12]\d|3[01])`;
const MONTH = '(?:0?[1-9]|1[0-2])';
const YEAR = String.raw`(?:19|20)\d{2}`;
const DATE = `(?:${DAY}[./-] ?${MONTH}[./-] ?${YEAR}|${YEAR}[./-] ?${MONTH}[./-] ?${DAY})`;
const DATES = new RegExp(
  String.raw`(?<!\p{Nd}[./-]?)${DATE}(?: ?[\u{2010}-\u{2015}-] ?${DATE})?(?![./-]?\p{Nd})`,
  'gu',
);
const AMOUNT = /^[1-9]\d{0,2}(?:[ .]\d{3}){2}$/;
const AMOUNT_DIGITS_MAX = 8;

function hostOf(name: string): string | null {
  try {
    return new URL(`https://${name}`).hostname.replace(/\.$/, '').replace(/^www\./, '');
  } catch {
    return null;
  }
}

function parse(shown: string): Address {
  try {
    const url = new URL(SCHEME.test(shown) ? shown : `https://${shown}`);
    const host = url.hostname.replace(/\.$/, '').replace(/^www\./, '');
    const login = url.username === '' && url.password === '' ? '' : '@';
    const port = url.port === '' ? '' : `:${url.port}`;
    return { shown, host, key: `${login}${host}${port}${url.pathname}${url.search}${url.hash}` };
  } catch {
    return { shown, host: '', key: shown };
  }
}

// A pattern that ends in $ tries every start of a long run, which takes quadratic time.
function withoutTail(match: string): string {
  let end = match.length;
  while (TAIL.has(match.charAt(end - 1))) end -= 1;
  return match.slice(0, end);
}

function writtenIn(text: string): Address[] {
  return [...text.matchAll(ADDRESS)]
    .map(([match]) => withoutTail(match))
    .filter((match) => SCHEME.test(match) || hasKnownTld(match.replace(/[:/?#].*$/su, '')))
    .map(parse);
}

// Networks link more than a plain pattern finds. A host found only that way gets a key that no plain address has.
function addressesIn(text: string): Address[] {
  const whole = writtenIn(text.normalize('NFC'));
  const glued = whole.map(({ shown }) => shown.split(GLUE).slice(1).join(' ')).join(' ');
  const written = [...whole, ...writtenIn(glued)];
  const hosts = new Set(written.map(({ host }) => host));
  const others = findHosts([text])
    .map(({ host }) => ({ shown: host, host: host.replace(/^www\./, ''), key: `~${host}` }))
    .filter(({ host }) => !hosts.has(host));
  return [...written, ...others];
}

function isPhone(shown: string): boolean {
  const digits = shown.replace(/\P{Nd}/gu, '').length;
  return !(digits <= AMOUNT_DIGITS_MAX && AMOUNT.test(shown));
}

function contactsIn(text: string): Contact[] {
  let rest = text.normalize('NFKC').replace(INVISIBLE, '');
  const take = (pattern: RegExp): string[] => {
    const found = rest.match(pattern) ?? [];
    rest = rest.replace(pattern, ' ');
    return [...found];
  };
  take(LINK);
  const named = [...take(EMAIL), ...take(MENTION)].map((shown) => ({
    shown,
    key: shown.toLowerCase(),
  }));
  rest = rest.replace(DATES, '\n');
  const phones = take(PHONE)
    .filter(isPhone)
    .map((shown) => ({
      shown,
      key: shown.replace(/[^\p{Nd}+]/gu, '').replace(/^00/, '+'),
    }));
  return [...named, ...phones];
}

function ownHosts({ domains, website }: KnownReferences): string[] {
  const names = domains.map((domain) => hostOf(domain.replace(SCHEME, '')));
  const site = website === null ? null : parse(website).host;
  return [...names, site].filter(
    (host): host is string => host !== null && host !== '' && !isSharedHost(host),
  );
}

function firstOfEach(found: readonly Contact[]): string[] {
  return [
    ...new Map([...found].reverse().map(({ key, shown }) => [key, shown])).values(),
  ].reverse();
}

export function unknownReferences(
  texts: readonly string[],
  known: KnownReferences,
): UnknownReferences {
  const own = ownHosts(known);
  const website = known.website === null ? [] : [known.website];
  const addresses = new Set(
    [...known.texts, ...website].flatMap(addressesIn).map(({ key }) => key),
  );
  const contacts = new Set(known.texts.flatMap(contactsIn).map(({ key }) => key));
  return {
    links: firstOfEach(
      texts
        .flatMap(addressesIn)
        .filter(({ key, host }) => !addresses.has(key) && !own.some((name) => isUnder(host, name))),
    ),
    contacts: firstOfEach(texts.flatMap(contactsIn).filter(({ key }) => !contacts.has(key))),
  };
}
