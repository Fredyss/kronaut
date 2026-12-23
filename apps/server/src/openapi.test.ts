import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OPENAPI_PATH, renderOpenApi } from './openapi.ts';

interface Operation {
  readonly operationId: string;
  readonly responses: Readonly<Record<string, { readonly content?: object }>>;
  readonly 'x-kronaut-action': string | null;
  readonly 'x-kronaut-auth': readonly string[];
}

const RESTRICTING = ['type', 'enum', 'const', 'anyOf', 'allOf', 'oneOf', '$ref'];
const BODILESS = ['204', '303'];
const OPEN_BY_DESIGN = ['doc', 'settings', 'signature'];
const OPEN_RESPONSES = ['mcp.endpoint', 'oauth.public_document'];

function openParts(schema: unknown, name: string): string[] {
  if (Array.isArray(schema)) return schema.flatMap((part) => openParts(part, name));
  if (typeof schema !== 'object' || schema === null) return [];
  const { properties = {}, additionalProperties, ...rest } = schema as Record<string, unknown>;
  return [
    ...(isUnrestricted(schema) || additionalProperties === true ? [name] : []),
    ...Object.entries(properties as object).flatMap(([key, part]) => openParts(part, key)),
    ...openParts(additionalProperties, name),
    ...['items', 'anyOf', 'allOf', 'oneOf'].flatMap((key) => openParts(rest[key], name)),
  ];
}

function isUnrestricted(schema: unknown): boolean {
  return (
    typeof schema === 'object' &&
    schema !== null &&
    !RESTRICTING.some((keyword) => keyword in schema)
  );
}

describe('contract_completeness (AUTH-02)', () => {
  const { paths } = JSON.parse(renderOpenApi()) as {
    paths: Record<string, Record<string, Operation>>;
  };
  const operations = Object.values(paths).flatMap((path) => Object.values(path));

  it('gives every route an auth mode, and an action unless it is public', () => {
    expect(operations.length).toBeGreaterThan(100);
    const undeclared = operations.filter((operation) => {
      const isPublic = operation['x-kronaut-auth'].includes('public');
      return (
        operation['x-kronaut-auth'].length === 0 || isPublic !== !operation['x-kronaut-action']
      );
    });
    expect(undeclared.map((operation) => operation.operationId)).toEqual([]);
  });

  it('declares a closed response for every route, so an unknown key never leaves the server', () => {
    const open = operations.flatMap(({ operationId, responses }) =>
      Object.entries(responses).flatMap(([status, { content }]) => {
        if (!/^[23]/.test(status) || BODILESS.includes(status)) return [];
        if (content === undefined) return [`${operationId} has no response schema`];
        const [media] = Object.values(content) as { schema: unknown }[];
        return openParts(media?.schema, operationId)
          .filter((name) => !OPEN_BY_DESIGN.includes(name) && !OPEN_RESPONSES.includes(name))
          .map((name) => `${operationId}: ${name}`);
      }),
    );
    expect(open).toEqual([]);
  });
});

describe('the closed response check', () => {
  it.each([
    [{}, ['x']],
    [{ description: 'Anything' }, ['x']],
    [{ type: 'object', additionalProperties: {} }, ['x']],
    [{ type: 'object', additionalProperties: true }, ['x']],
    [{ type: 'object', properties: { a: { description: 'Anything' } } }, ['a']],
    [{ type: 'array', items: { type: 'string' } }, []],
    [{ type: 'object', properties: { a: { const: 1 } }, additionalProperties: false }, []],
  ])('reads %j', (schema, open) => {
    expect(openParts(schema, 'x')).toEqual(open);
  });
});

describe('openapi.json', () => {
  it('matches the registered routes', () => {
    expect(
      readFileSync(OPENAPI_PATH, 'utf8') === renderOpenApi(),
      'packages/contract/openapi.json is stale: run `pnpm gen:api`',
    ).toBe(true);
  });
});
