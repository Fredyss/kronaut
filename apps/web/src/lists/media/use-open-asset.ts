import type { MediaGetResponse } from '@kronaut/sdk';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { errorStatus } from '../../base/api/errors.ts';
import { assetQuery, type LibraryAsset, usageQuery } from './queries.ts';

const USAGE_READ_AT_MOST = 50;

type Opened = Pick<LibraryAsset, 'id' | 'brandImage'>;

function leftLibrary(asset: MediaGetResponse | undefined): boolean {
  return asset !== undefined && (asset.state === 'rejected' || asset.duplicateOf !== null);
}

function countOf(posts: readonly unknown[] | undefined, last: number | undefined) {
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
  const [opened, setOpened] = useState<Opened | null>(null);
  const [seen, setSeen] = useState<LibraryAsset | null>(null);
  const listed = items?.find((item) => item.id === opened?.id) ?? null;
  if (listed !== null && listed !== seen) setSeen(listed);
  const unlisted = useUnlisted(workspaceId, listed === null ? (opened?.id ?? null) : null);
  if (unlisted.gone) setOpened(null);
  const last = opened !== null && seen?.id === opened.id ? seen : null;
  const asset = unlisted.asset ?? last;
  const usageCount = countOf(unlisted.posts, last?.usageCount);
  const alone =
    opened === null || asset === null || usageCount === undefined
      ? null
      : { ...asset, usageCount, brandImage: opened.brandImage };
  return { open: listed ?? alone, setOpened };
}
