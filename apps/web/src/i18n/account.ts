import * as en from '@kronaut/i18n/account/messages/en';
import { routeMessages } from './route-messages.ts';

export const m = await routeMessages(en, {
  sk: () => import('@kronaut/i18n/account/messages/sk'),
  cs: () => import('@kronaut/i18n/account/messages/cs'),
});
