import { domainToASCII, domainToUnicode } from 'node:url';

export const EMAIL_MAX_LENGTH = 320;
const SPELLINGS_MAX = 16;

function splitAddress(email: string): readonly [name: string, domain: string] {
  const at = email.lastIndexOf('@');
  return at === -1 ? [email, ''] : [email.slice(0, at), email.slice(at + 1)];
}

// The conversion also cuts at "/" and turns wide letters into plain ones. Only a domain that comes back unchanged is the same one.
function technicalDomain(domain: string): string {
  const technical = domainToASCII(domain);
  return domainToUnicode(technical) === domain ? technical : domain;
}

// NFC runs again because some capitals, such as J with a caron, only have one character once they are small.
export function normalizeEmail(email: string): string {
  const small = email.trim().normalize('NFC').toLowerCase().normalize('NFC');
  const [name, domain] = splitAddress(small);
  return domain === '' ? small : `${name}@${technicalDomain(domain)}`;
}

// Before, NFC ran only ahead of the small letters. A capital that has no character with all its marks then left some of them apart.
function writtenBefore(letter: string): string {
  const [base = '', ...marks] = letter.normalize('NFD');
  const before = [base.toUpperCase(), ...marks].join('').normalize('NFC').toLowerCase();
  return before.normalize('NFC') === letter ? before : letter;
}

function spellingsOf(text: string): readonly string[] {
  let all = [''];
  for (const letter of text.match(/\P{M}\p{M}*|^\p{M}+/gu) ?? []) {
    const before = writtenBefore(letter);
    const ways = before === letter || all.length >= SPELLINGS_MAX ? [letter] : [letter, before];
    all = all.flatMap((start) => ways.map((way) => start + way));
  }
  return all;
}

// Accounts made before normalizeEmail did all of this are stored in one of the other spellings.
export function storedSpellings(normalized: string): readonly string[] {
  const [, domain] = splitAddress(normalized);
  const readable = domainToUnicode(domain);
  if (domain === '' || technicalDomain(readable) !== domain) return spellingsOf(normalized);
  const name = normalized.slice(0, -domain.length);
  return [...new Set([domain, readable].flatMap((host) => spellingsOf(name + host)))];
}
