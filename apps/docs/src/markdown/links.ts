import { posix } from 'node:path';
import { REPO_URL } from '../repo.ts';

export interface LinkMap {
  readonly pages: ReadonlySet<string>;
  readonly moved: ReadonlyMap<string, string>;
}

const EXTERNAL = /^(?:https?:|mailto:)/;

export function resolveLink(href: string, source: string, map: LinkMap): string {
  if (EXTERNAL.test(href) || href.startsWith('/')) return href;
  const [file = '', anchor = ''] = href.split('#');
  const target = file === '' ? source : posix.normalize(posix.join(posix.dirname(source), file));
  const moved = map.moved.get(anchor === '' ? target : `${target}#${anchor}`);
  if (moved !== undefined) return moved;
  if (file === '') return href;
  const kind = file.endsWith('/') ? 'tree' : 'blob';
  return `${REPO_URL}/${kind}/main/${target}${anchor === '' ? '' : `#${anchor}`}`;
}

export function isExternal(href: string): boolean {
  return EXTERNAL.test(href);
}
