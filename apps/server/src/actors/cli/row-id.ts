import { decodePublicId, ID_PREFIXES, type IdKind } from '@kronaut/core';
import type { CliMessages } from '@kronaut/i18n/cli';
import { UsageError } from './errors.ts';

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function rowIdOf(
  kind: IdKind,
  value: string,
  invalid: (messages: CliMessages, prefix: string) => string,
): string {
  const lowered = value.toLowerCase();
  const id = UUID.test(lowered) ? lowered : decodePublicId(kind, value);
  if (id !== null) return id;
  throw new UsageError((m) => invalid(m, `${ID_PREFIXES[kind]}_`));
}
