import * as z from 'zod';

export const USERNAME = /^[A-Za-z][A-Za-z0-9_]{3,31}$/;

export const telegramCredentials = z.object({
  chatId: z.string().regex(/^-?\d{1,20}$/),
  botId: z.string().regex(/^\d{1,20}$/),
});
export type TelegramCredentials = z.infer<typeof telegramCredentials>;
