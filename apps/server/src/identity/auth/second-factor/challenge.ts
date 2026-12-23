import { TOKEN_PREFIX } from '../../../base/crypto/crypto.ts';

// Says only that this person's password was right.
export const CHALLENGE = { prefix: TOKEN_PREFIX.challenge, ttlSeconds: 5 * 60 } as const;
