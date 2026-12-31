import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import type { LibraryAsset } from '../../records/media/library.ts';
import { assetQuery, type OpenAsset, type OwnAsset, usageQuery } from './queries.ts';

const USAGE_READ_AT_MOST = 50;

function leftLibrary(asset: OwnAsset | undefined): boolean {
  return asset?.state === 'rejected' || (asset?.duplicateOf ?? null) !== null;
}

function countOf(posts: readonly unknown[] | undefined, last: number | null): number | null {
  if (posts === undefined) return last;
  return posts.length < USAGE_READ_AT_MOST ? posts.length : Math.max(posts.length, last ?? 0);
}

// Newer uploads push an asset off the pages that are read again. An open one that isn't there is asked for by itself.
function useUnlisted(workspaceId: string, id: string | null) {
  const client = useApiClient();
  const enabled = id !== null;
  const own = useQuery({ ...assetQuery(client, workspaceId, id ?? ''), enabled });
  const usage = useQuery({ ...usageQuery(client, workspaceId, id ?? ''), enabled });
  return {
    asset: own.data,
    posts: usage.data,
    gone: enabled && (errorStatus(own.error) === 404 || leftLibrary(own.data)),
  };
}

export function useOpenAsset(workspaceId: string, items: readonly LibraryAsset[] | undefined) {
  const [opened, setOpened] = useState<OpenAsset | null>(null);
  const listed = items?.find((item) => item.id === opened?.id) ?? null;
  if (listed !== null && listed !== opened) setOpened(listed);
  const unlisted = useUnlisted(workspaceId, listed === null ? (opened?.id ?? null) : null);
  if (unlisted.gone) setOpened(null);
  if (listed !== null || opened === null) return { open: listed, setOpened };
  const usageCount = countOf(unlisted.posts, opened.usageCount);
  return { open: { ...opened, ...unlisted.asset, usageCount }, setOpened };
}
