export interface Schema {
  readonly type?: string | readonly string[];
  readonly format?: string;
  readonly enum?: readonly unknown[];
  readonly const?: unknown;
  readonly properties?: Readonly<Record<string, Schema>>;
  readonly required?: readonly string[];
  readonly items?: Schema;
  readonly anyOf?: readonly Schema[];
  readonly oneOf?: readonly Schema[];
  readonly description?: string;
  readonly minimum?: number;
  readonly maximum?: number;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly minItems?: number;
  readonly maxItems?: number;
}

export interface Field {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly note: string;
}

const WIDEST = 2 ** 53 - 1;

export function options(schema: Schema): readonly Schema[] {
  return schema.anyOf ?? schema.oneOf ?? [];
}

function present(schema: Schema): readonly Schema[] {
  const found = options(schema).filter((option) => option.type !== 'null');
  return found.length === 0 ? [schema] : found;
}

function nullable(schema: Schema): boolean {
  return (
    options(schema).some((option) => option.type === 'null') ||
    (Array.isArray(schema.type) && schema.type.includes('null'))
  );
}

function kindOf(schema: Schema): string {
  if (schema.const !== undefined) return JSON.stringify(schema.const);
  if (schema.enum !== undefined)
    return schema.enum.map((value) => JSON.stringify(value)).join(', ');
  if (schema.type === 'array') return `array of ${typeOf(schema.items ?? {})}`;
  if (schema.format === 'date-time') return 'time';
  const types = [schema.type ?? 'any'].flat().filter((type) => type !== 'null');
  return types.join(' or ');
}

function typeOf(schema: Schema): string {
  const kinds = [...new Set(present(schema).map(kindOf))].join(' or ');
  return nullable(schema) ? `${kinds} or null` : kinds;
}

function between(min: number | undefined, max: number | undefined, unit: string): string {
  const low = min === undefined || Math.abs(min) >= WIDEST ? undefined : min;
  const high = max === undefined || max >= WIDEST ? undefined : max;
  if (low !== undefined && high !== undefined) return `${low} to ${high}${unit}`;
  if (high !== undefined) return `at most ${high}${unit}`;
  return low === undefined || low === 0 ? '' : `at least ${low}${unit}`;
}

function noteOf(schema: Schema): string {
  const [first = schema] = present(schema);
  return [
    first.description ?? schema.description ?? '',
    between(first.minimum, first.maximum, ''),
    between(first.minLength, first.maxLength, ' characters'),
    between(first.minItems, first.maxItems, ' items').replace(/ 1 items$/, ' 1 item'),
  ]
    .filter((part) => part !== '')
    .join('; ');
}

function merged(lists: readonly (readonly Field[])[]): Field[] {
  const named = Map.groupBy(lists.flat(), ({ name }) => name);
  return [...named.values()].map((same) => {
    const [first] = same as [Field];
    return {
      name: first.name,
      type: [...new Set(same.map(({ type }) => type))].join(' or '),
      required: same.length === lists.length && same.every(({ required }) => required),
      note: same.find(({ note }) => note !== '')?.note ?? '',
    };
  });
}

function children(schema: Schema, name: string): Field[] {
  const lists = present(schema).map((option) => {
    if (option.type === 'array') return children(option.items ?? {}, `${name}[]`);
    return option.properties === undefined ? [] : fields(option, `${name}.`);
  });
  return merged(lists.filter((list) => list.length > 0));
}

export function fields(schema: Schema, prefix = ''): Field[] {
  const required = new Set(schema.required ?? []);
  return Object.entries(schema.properties ?? {}).flatMap(([key, value]) => {
    const name = `${prefix}${key}`;
    const field = { name, type: typeOf(value), required: required.has(key), note: noteOf(value) };
    return [field, ...children(value, name)];
  });
}
