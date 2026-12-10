import { Schema } from 'prosemirror-model';
import { DocError } from './doc-error.ts';

export const DOC_SCHEMA_V = 1;

export const schemaV1 = new Schema({
  nodes: {
    doc: { content: 'paragraph+' },
    paragraph: { content: 'inline*', group: 'block' },
    text: { group: 'inline' },
    hardBreak: { inline: true, group: 'inline', selectable: false },
  },
});

export function schemaFor(v: number): Schema {
  if (v === 1) {
    return schemaV1;
  }
  throw new DocError('unknown_schema_version');
}

export interface NodeJson {
  readonly type: string;
  readonly text?: string;
  readonly content?: readonly NodeJson[];
}

export interface DocJson {
  readonly type: 'doc';
  readonly content: readonly NodeJson[];
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNodes(value: unknown): value is readonly NodeJson[] {
  return Array.isArray(value) && value.every(isNodeJson);
}

function isNodeJson(value: unknown): value is NodeJson {
  return (
    isRecord(value) &&
    typeof value.type === 'string' &&
    (value.text === undefined || typeof value.text === 'string') &&
    (value.content === undefined || isNodes(value.content))
  );
}

function isDocJson(value: unknown): value is DocJson {
  return isRecord(value) && value.type === 'doc' && isNodes(value.content);
}

export function storedDoc(value: unknown): DocJson {
  if (isDocJson(value)) return value;
  throw new DocError('invalid_doc');
}
