import { messages, readRepo } from '../repo.ts';
import type { Schema } from './schema.ts';

export interface Parameter {
  readonly in: 'path' | 'query' | 'header';
  readonly name: string;
  readonly required?: boolean;
  readonly schema: Schema;
  readonly description?: string;
}

interface Content {
  readonly content?: Readonly<Record<string, { readonly schema?: Schema }>>;
}

interface RawOperation {
  readonly operationId: string;
  readonly summary: string;
  readonly description?: string;
  readonly tags: readonly string[];
  readonly parameters?: readonly Parameter[];
  readonly requestBody?: Content;
  readonly responses: Readonly<Record<string, Content>>;
  readonly 'x-kronaut-auth'?: readonly string[];
  readonly 'x-kronaut-action'?: string | null;
}

export interface Operation extends RawOperation {
  readonly method: string;
  readonly route: string;
}

interface Document {
  readonly paths: Readonly<Record<string, Readonly<Record<string, RawOperation>>>>;
}

export function keyOperations(): readonly Operation[] {
  const { paths } = JSON.parse(readRepo('packages/contract/openapi.json')) as Document;
  return Object.entries(paths).flatMap(([route, methods]) =>
    Object.entries(methods)
      .filter(([, operation]) => operation['x-kronaut-auth']?.includes('grant'))
      .map(([method, operation]) => ({ ...operation, method: method.toUpperCase(), route })),
  );
}

export function permissionLabel(action: string): string {
  const label = messages('integrations')[`integrations_api_keys_scope_${action.replace(':', '_')}`];
  if (typeof label !== 'string') throw new Error(`No label for the permission ${action}.`);
  return label;
}

export function responseSchema({ responses }: Operation): Schema | undefined {
  const [, ok] = Object.entries(responses).find(([status]) => status.startsWith('2')) ?? [];
  return ok?.content?.['application/json']?.schema;
}

export function successStatus({ responses }: Operation): string {
  return Object.keys(responses).find((status) => status.startsWith('2')) ?? '';
}
