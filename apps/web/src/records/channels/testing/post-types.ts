import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Channel } from '../queries.ts';

type PostTypes = Channel['postTypes'];

// What the server's channels list sends for each provider; a server test (channel-rules.test.ts) keeps it in step.
const ALL = JSON.parse(
  readFileSync(join(import.meta.dirname, 'post-types.json'), 'utf8'),
) as Record<string, PostTypes>;

export function postTypesOf(provider: string): PostTypes {
  return ALL[provider] ?? [];
}

export function mediaOf(provider: string, id: string): PostTypes[number]['media'] {
  const found = postTypesOf(provider).find((type) => type.id === id);
  if (found === undefined) throw new Error(`no ${provider} post type ${id}`);
  return found.media;
}
