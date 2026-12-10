import { apiKeys } from './api-keys.ts';
import { approvals } from './approvals.ts';
import { calendarPostMenu } from './calendar-post-menu.ts';
import { channelConnect } from './channel-connect.ts';
import { composer } from './composer.ts';
import type { Drive } from './support.ts';

export const drives: Readonly<Record<string, Drive>> = {
  composer,
  'calendar-post-menu': calendarPostMenu,
  'api-keys': apiKeys,
  'channel-connect': channelConnect,
  approvals,
};
