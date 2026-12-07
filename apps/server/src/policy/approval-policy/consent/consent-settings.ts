import type { ProviderManifest } from '@kronaut/core';
import * as z from 'zod';
import type { IssueDetail } from '../../../base/http/errors.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';

export const ConsentBody = z.record(z.string().max(64), z.unknown());

export type ConsentGiven = Readonly<Record<string, unknown>>;

export type ConsentSchema = NonNullable<ProviderManifest['consentSettings']>;

export type ParsedConsent =
  | { readonly kind: 'parsed'; readonly settings: unknown }
  | { readonly kind: 'invalid'; readonly details: readonly IssueDetail[] };

export function consentSchemaOf(
  providers: ProviderRegistry,
  provider: string,
): ConsentSchema | undefined {
  return providers.get(provider)?.manifest.consentSettings;
}

function valueAt(value: unknown, path: readonly PropertyKey[]): unknown {
  let current = value;
  for (const key of path) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
      return undefined;
    }
    current = (current as Readonly<Record<PropertyKey, unknown>>)[key];
  }
  return current;
}

function detailsOf(error: z.ZodError, value: unknown, path: string): IssueDetail[] {
  return error.issues.map((issue) => ({
    path: [path, ...issue.path.map(String)].join('.'),
    code:
      issue.code === 'invalid_type' && valueAt(value, issue.path) === undefined
        ? 'setting_required'
        : issue.code,
  }));
}

export function parseConsent(schema: ConsentSchema, value: unknown, path: string): ParsedConsent {
  const parsed = schema.safeParse(value);
  if (parsed.success) return { kind: 'parsed', settings: parsed.data };
  return { kind: 'invalid', details: detailsOf(parsed.error, value, path) };
}

// The choices a person must make are what the schema reports missing from an empty object; it has no defaults.
export function missingConsent(schema: ConsentSchema, path: string): IssueDetail[] {
  const parsed = schema.safeParse({});
  const fields = parsed.success
    ? []
    : parsed.error.issues.flatMap((issue) =>
        issue.path.length === 0 ? [] : [issue.path.map(String).join('.')],
      );
  const unique = [...new Set(fields)];
  if (unique.length === 0) return [{ path, code: 'setting_required' }];
  return unique.map((field) => ({ path: `${path}.${field}`, code: 'setting_required' }));
}
