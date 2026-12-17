import { m } from './i18n.ts';

export function apiErrorMessage(code: string): string {
  switch (code) {
    case 'unauthenticated':
      return m.error_invalid_credentials();
    case 'rate_limited':
      return m.error_rate_limited();
    case 'unavailable':
      return m.error_unavailable();
    case 'forbidden':
      return m.error_forbidden();
    case 'invalid_request':
      return m.error_invalid_request();
    default:
      return m.error_generic();
  }
}
