import { escapeHtml } from '../html/escape.ts';
import type { Page } from '../page.ts';
import {
  keyOperations,
  type Operation,
  type Parameter,
  permissionLabel,
  responseSchema,
  successStatus,
} from './operations.ts';
import { prose } from './prose.ts';
import { type Field, fields, options, type Schema } from './schema.ts';

interface Topic {
  readonly tags: readonly string[];
  readonly title: string;
  readonly lead: string;
}

const TOPICS: Readonly<Record<string, Topic>> = {
  posts: {
    tags: ['posts', 'short-links'],
    title: 'Posts',
    lead: 'Create, edit, check, schedule and list posts, with their tags, series and short links.',
  },
  approvals: {
    tags: ['approvals'],
    title: 'Approvals',
    lead: 'Ask a person to approve a post and read what they decided.',
  },
  destinations: {
    tags: ['destinations'],
    title: 'Destinations',
    lead: 'Handle one channel of a post: what needs action, sending again and canceling.',
  },
  channels: {
    tags: ['channels', 'brands', 'groups'],
    title: 'Channels, brands and groups',
    lead: 'Read where a key can post: channels, their queues, brands and groups.',
  },
  media: {
    tags: ['media', 'brand-images'],
    title: 'Media',
    lead: "Upload images and videos, import them from a link, make them in a brand's style and manage the library.",
  },
  analytics: {
    tags: ['analytics'],
    title: 'Analytics',
    lead: 'Read the numbers the networks report for posts and channels.',
  },
  comments: {
    tags: ['comments'],
    title: 'Comments',
    lead: 'Read and write the internal comments on a post.',
  },
};
const LAST = /\/(?:post-imports|series|tags|saved-texts)(?:\/|$)/;
const SKIPPED = new Set(['mcp']);
const WORKSPACE = '/v1/workspaces/{workspaceId}';
const POST = '[the post](/api/posts#the-post-object)';

function cell(text: string): string {
  return escapeHtml(text).replaceAll('|', String.raw`\|`).replaceAll('\n', ' ');
}

function table(rows: readonly Field[]): string {
  const lines = rows.map(({ name, type, required, note }) => {
    const need = required ? 'required' : 'optional';
    return `| \`${name}\` | ${cell(type)} | ${need} | ${cell(note)} |`;
  });
  return ['| Field | Type | | Notes |', '|---|---|---|---|', ...lines].join('\n');
}

function details(title: string, body: string): string {
  return `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>`;
}

function parameters(operation: Operation): string[] {
  const shown = (operation.parameters ?? []).filter(({ name }) => name !== 'workspaceId');
  if (shown.length === 0) return [];
  const row = (parameter: Parameter): Field => {
    const [field] = fields({ properties: { [parameter.name]: parameter.schema } });
    const note = [`in the ${parameter.in}`, parameter.description ?? '', field?.note ?? ''];
    const key = parameter.name === 'Idempotency-Key';
    return {
      name: parameter.name,
      type: field?.type ?? 'string',
      required: parameter.required === true,
      note: key ? 'in the header; 8 to 128 characters' : note.filter(Boolean).join('; '),
    };
  };
  return ['**Parameters**', '', table(shown.map(row)), ''];
}

function variantTitle(schema: Schema): string {
  const constant = Object.entries(schema.properties ?? {}).find(([, { const: value }]) => value);
  return constant === undefined
    ? '**Body**'
    : `**Body** with \`"${constant[0]}": ${JSON.stringify(constant[1].const)}\``;
}

function body(operation: Operation): string[] {
  const content = operation.requestBody?.content;
  if (content === undefined) return [];
  const schema = content['application/json']?.schema;
  if (schema === undefined)
    return [`**Body:** the raw bytes, as \`${Object.keys(content)[0]}\`.`, ''];
  const variants = options(schema).length === 0 ? [schema] : options(schema);
  return variants.flatMap((variant) => [variantTitle(variant), '', table(fields(variant)), '']);
}

function answer(operation: Operation, post: string): string[] {
  const status = successStatus(operation);
  const schema = responseSchema(operation);
  if (schema === undefined) return [`**Answer:** \`${status}\` with no body.`];
  if (JSON.stringify(schema) === post) return [`**Answer:** \`${status}\` with ${POST}.`];
  return [`**Answer:** \`${status}\``, '', details('Fields of the answer', table(fields(schema)))];
}

function operationMarkdown(operation: Operation, post: string): string {
  const action = operation['x-kronaut-action'] ?? '';
  return [
    `## ${operation.summary}`,
    '',
    '```http',
    `${operation.method} ${operation.route.replace(WORKSPACE, '/v1/workspaces/{workspaceId}')}`,
    '```',
    '',
    ...(operation.description === undefined ? [] : [prose(operation.description), '']),
    `**Permission:** ${permissionLabel(action)} (\`${action}\`). **Operation:** \`${operation.operationId}\``,
    '',
    ...parameters(operation),
    ...body(operation),
    ...answer(operation, post),
  ].join('\n');
}

function postObject(schema: Schema): string {
  const lead = 'Most writing routes answer with the whole post in this form.';
  return ['## The post object', '', lead, '', table(fields(schema))].join('\n');
}

export function referencePages(group: string): readonly Page[] {
  const operations = keyOperations();
  const covered = new Set([...SKIPPED, ...Object.values(TOPICS).flatMap(({ tags }) => tags)]);
  const missing = operations.find(({ tags }) => !covered.has(tags[0] ?? ''));
  if (missing !== undefined) throw new Error(`No reference page takes ${missing.operationId}.`);
  const read = operations.find(({ operationId }) => operationId === 'posts.get');
  const post = read === undefined ? undefined : responseSchema(read);
  if (post === undefined) throw new Error('posts.get has no response schema.');
  const shape = JSON.stringify(post);
  return Object.entries(TOPICS).map(([name, { tags, title, lead }]) => {
    const own = operations.filter((operation) => tags.includes(operation.tags[0] ?? ''));
    const ordered = [
      ...own.filter(({ route }) => !LAST.test(route)),
      ...own.filter(({ route }) => LAST.test(route)),
    ];
    const parts = ordered.map((operation) => operationMarkdown(operation, shape));
    return {
      path: `api/${name}`,
      group,
      title,
      description: lead,
      markdown: [...parts, ...(name === 'posts' ? [postObject(post)] : [])].join('\n\n'),
      source: 'packages/contract/openapi.json',
    };
  });
}
