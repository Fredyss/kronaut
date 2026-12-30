import type { ProviderError } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { withoutSecrets } from './secrets.ts';

const CODE_MAX = 100;
const MESSAGE_MAX = 2000;

const Text = z.string().max(MESSAGE_MAX);
const Code = z.string().max(CODE_MAX);

// An error of a network as it is stored and sent between the two processes.
export const ProviderFaultSchema = z.object({
  kind: z.enum([
    'transient',
    'ambiguous',
    'permanent',
    'duplicate',
    'rate_limited',
    'auth_expired',
    'auth_revoked',
    'app_config',
  ]),
  code: Code.optional(),
  message: Text.optional(),
  retryAt: z.string().max(64).optional(),
  unproven: z.literal(true).optional(),
});

export type ProviderFault = z.infer<typeof ProviderFaultSchema>;

function shown(text: string | undefined, max: number): string | undefined {
  return text === undefined ? undefined : withoutSecrets(text).slice(0, max);
}

export function faultOf(error: ProviderError): ProviderFault {
  const code = 'code' in error ? shown(error.code, CODE_MAX) : undefined;
  const message = 'detail' in error ? shown(error.detail, MESSAGE_MAX) : undefined;
  return {
    kind: error.kind,
    ...(code === undefined ? {} : { code }),
    ...(message === undefined ? {} : { message }),
    ...(error.kind === 'rate_limited' ? { retryAt: error.resetAt.toString() } : {}),
    ...('unproven' in error && error.unproven === true ? { unproven: true } : {}),
  };
}

function resetOf(fault: ProviderFault): Temporal.Instant {
  if (fault.retryAt === undefined) return Temporal.Instant.fromEpochMilliseconds(0);
  return Temporal.Instant.fromEpochMilliseconds(Date.parse(fault.retryAt));
}

export function errorOf(fault: ProviderFault): ProviderError {
  const { kind, code } = fault;
  const detail = fault.message === undefined ? {} : { detail: fault.message };
  switch (kind) {
    case 'transient':
    case 'ambiguous':
      return { kind, ...detail };
    case 'permanent':
    case 'app_config':
      return { kind, code: code ?? kind, ...detail };
    case 'rate_limited':
      return { kind, scope: 'account', resetAt: resetOf(fault) };
    case 'duplicate':
    case 'auth_expired':
    case 'auth_revoked':
      return { kind };
  }
}
