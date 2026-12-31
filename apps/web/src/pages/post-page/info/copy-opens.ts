import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../../../base/api/client.ts';
import {
  channelProblem,
  contentProblem,
  repeatsChannel,
} from '../../../composer/compose/content/problem.ts';
import { channelsQuery } from '../../../records/channels/queries.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { Assets } from '../stage/versions.ts';

interface Loaded {
  readonly workspaceId: string;
  readonly assets: Assets;
  readonly loading: boolean;
}

function contentOpens({ items, variants }: Post, { assets, loading }: Loaded): boolean {
  const versions = [items, ...variants.map((variant) => variant.items)];
  return versions.every((version) => {
    const problem = contentProblem(version, assets);
    return problem === null || (loading && problem === 'media_unavailable');
  });
}

// Whether the composer opens a copy of the post. A copy takes every channel, also a canceled one and one that is live.
// Until the media and the channels are loaded, only what depends on them can't be told.
export function useCopyOpens(post: Post, loaded: Loaded): boolean {
  const { data = [], isPending } = useQuery(channelsQuery(useApiClient(), loaded.workspaceId));
  const assets = loaded.loading ? null : loaded.assets;
  if (repeatsChannel(post) || !contentOpens(post, loaded)) return false;
  return (
    isPending || post.destinations.every((d) => channelProblem(post, d, data, assets) === null)
  );
}
