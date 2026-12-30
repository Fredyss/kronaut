import { domainToASCII, domainToUnicode } from 'node:url';

export const EMAIL_MAX_LENGTH = 320;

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

// Accounts made before normalizeEmail did all of this are stored in one of the other spellings.
export function storedSpellings(normalized: string): readonly string[] {
  const [name, domain] = splitAddress(normalized);
  if (domain === '') return [normalized];
  const names = [name, name.replace(/[ẖẗẘẙǰ]/g, (letter) => letter.normalize('NFD'))];
  const domains = [domain, domain.includes('xn--') ? domainToUnicode(domain) || domain : domain];
  return [...new Set(domains.flatMap((host) => names.map((local) => `${local}@${host}`)))];
}
