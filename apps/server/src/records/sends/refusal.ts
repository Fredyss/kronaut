import * as z from 'zod';
import { ProviderFaultSchema } from '../../base/broker/provider-fault.ts';

// `absent` stands only on a part that was sent more than once: a check found the last send missing.
const RefusalSchema = z.union([z.object({ kind: z.literal('absent') }), ProviderFaultSchema]);

export type Refusal = z.infer<typeof RefusalSchema>;

export function refusalOf(value: unknown): Refusal | null {
  if (value === null || value === undefined) return null;
  return RefusalSchema.parse(value);
}
