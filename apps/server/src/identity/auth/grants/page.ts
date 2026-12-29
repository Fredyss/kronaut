import { cursorAfter } from '../../../base/http/cursor-page.ts';
import { invalid } from '../../../base/http/issues.ts';

export const LIST_DEFAULT_LIMIT = 50;
export const LIST_MAX_LIMIT = 100;

export interface GrantPage {
  readonly after: string | null;
  readonly limit: number;
}

export function grantPage(cursor: string | undefined, limit: string | undefined): GrantPage {
  const after = cursorAfter('grant', cursor);
  const size = limit === undefined ? LIST_DEFAULT_LIMIT : Number(limit);
  if (!/^[0-9]{1,3}$/.test(limit ?? '1') || size < 1 || size > LIST_MAX_LIMIT) {
    throw invalid([{ path: 'query.limit', code: 'invalid_limit' }]);
  }
  return { after, limit: size };
}
