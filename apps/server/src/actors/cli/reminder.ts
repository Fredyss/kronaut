import { toDate } from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import { deleteAfter } from '../../base/workspaces/open.ts';
import { DELETIONS_FILE } from '../../infrastructure/deletion-log/lines.ts';
import { locale, messages } from './context.ts';
import { moment } from './format.ts';

// A restore gives every closed workspace its 7 days again, from the start of its transaction.
export function undoReminder(restored: Temporal.Instant): string {
  const until = deleteAfter(toDate(restored));
  return messages.restore_deletions({ file: DELETIONS_FILE, date: moment(locale, until) });
}
