export const RFC_4648 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

const CHAR_BITS = 5;

export function base32(bytes: Uint8Array, alphabet: string): string {
  if ((bytes.length * 8) % CHAR_BITS !== 0) throw new RangeError('needs a multiple of 5 bytes');
  const bits = Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join('');
  return bits.replaceAll(/.{5}/g, (chunk) => alphabet.charAt(Number.parseInt(chunk, 2)));
}
