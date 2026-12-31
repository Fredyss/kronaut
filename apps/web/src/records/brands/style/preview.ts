import {
  type BrandImagesPreviewData,
  type BrandImagesPreviewResponse,
  brandImagesPreview,
  type Client,
} from '@kronaut/sdk';
import { hashKey, queryOptions, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useApiClient } from '../../../base/api/client.ts';
import { detailCodes, errorCode, isUnauthenticated } from '../../../base/api/errors.ts';
import { type ImageProblem, imageProblem } from './image-problem.ts';

export type PreviewBody = BrandImagesPreviewData['body'];
export type Picture = BrandImagesPreviewResponse;

export interface Preview {
  readonly picture: Picture | null;
  readonly problem: ImageProblem | null;
  readonly pending: boolean;
}

export interface PreviewRequest {
  readonly workspaceId: string;
  readonly body: PreviewBody | null;
  readonly styleVersion: number;
}

const TYPING_MS = 400;
const BUSY_RETRIES = 4;

function isBusy(error: unknown): boolean {
  return errorCode(error) === 'unavailable' && !detailCodes(error).includes('took_too_long');
}

export const previewKey = (workspaceId: string) => ['brand-image-preview', workspaceId] as const;

function previewQuery(client: Client, request: PreviewRequest) {
  const { workspaceId, body, styleVersion } = request;
  return queryOptions({
    queryKey: [...previewKey(workspaceId), styleVersion, body],
    queryFn: async ({ signal }) => {
      if (body === null) throw new Error('nothing to preview');
      return (await brandImagesPreview({ client, path: { workspaceId }, body, signal })).data;
    },
    enabled: body !== null,
    retry: (failures, error) => isBusy(error) && failures < BUSY_RETRIES,
    retryDelay: (failures) => 500 * 2 ** failures,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 60_000,
  });
}

function useSettled(request: PreviewRequest): PreviewRequest {
  const [settled, setSettled] = useState(request);
  const now = hashKey([request]);
  useEffect(() => {
    const timer = setTimeout(() => {
      const [next] = JSON.parse(now) as [PreviewRequest];
      setSettled(next);
    }, TYPING_MS);
    return () => clearTimeout(timer);
  }, [now]);
  return settled;
}

// The last picture stays while the next one is drawn or refused, so the preview never flashes empty.
export function usePreview(request: PreviewRequest): Preview {
  const client = useApiClient();
  const settled = useSettled(request);
  const drawn = useQuery(previewQuery(client, settled));
  const [last, setLast] = useState<Picture | null>(null);
  if (drawn.data !== undefined && drawn.data !== last) setLast(drawn.data);
  const behind = hashKey([settled]) !== hashKey([request]);
  const failed = drawn.isError && !behind && !isUnauthenticated(drawn.error);
  return {
    picture: request.body === null ? null : (drawn.data ?? last),
    problem: failed && request.body !== null ? imageProblem(drawn.error) : null,
    pending: request.body !== null && (behind || drawn.isFetching),
  };
}
