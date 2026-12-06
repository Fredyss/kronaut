const PATTERNS: readonly RegExp[] = [
  /kro_[A-Za-z0-9_-]+/g,
  /(bearer\s+)[A-Za-z0-9._~+/=-]+/gi,
  /("?(?:api[_-]?key|token|secret|password|cf[_-]access[_-]client[_-](?:id|secret))"?\s*[:=]\s*"?)[^"\s,}]+/gi,
];

const MASK = '[redacted]';

export function redact(text: string, secrets: readonly string[] = []): string {
  let out = text;
  for (const secret of secrets) {
    if (secret.length >= 8) out = out.replaceAll(secret, MASK);
  }
  for (const pattern of PATTERNS) {
    out = out.replace(pattern, (match, lead?: unknown) =>
      typeof lead === 'string' && match.startsWith(lead) ? `${lead}${MASK}` : MASK,
    );
  }
  return out;
}
