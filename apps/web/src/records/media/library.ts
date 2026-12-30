import { type Client, type MediaListResponse, mediaList } from '@kronaut/sdk';
import { cursorPagesQuery } from '../../base/api/cursor-pages.ts';

export type LibraryAsset = MediaListResponse['items'][number];
export type LibraryKind = 'image' | 'video';

export function libraryKey(workspaceId: string) {
  return ['media', workspaceId] as const;
}

export function libraryQuery(client: Client, workspaceId: string, kind: LibraryKind | null) {
  return cursorPagesQuery(
    [...libraryKey(workspaceId), 'list', kind ?? 'all'],
    async (cursor) =>
      (
        await mediaList({
          client,
          path: { workspaceId },
          query: { ...(kind === null ? {} : { kind }), ...cursor },
        })
      ).data,
  );
}
