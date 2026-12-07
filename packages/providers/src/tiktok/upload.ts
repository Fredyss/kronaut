import { ProviderFailure, type PublishContext } from '@kronaut/core';
import * as z from 'zod';
import { send } from '../_kit/http.ts';
import { permanent } from '../_kit/meta-graph.ts';
import { callApi } from './api.ts';
import type { ByteRange, ChunkPlan } from './chunks.ts';

const UPLOAD_HOST = 'open-upload.tiktokapis.com';
const BASE_TIMEOUT_MS = 60_000;
const BYTES_PER_MS = 125;

export const publishId = z.string().regex(/^[A-Za-z0-9_.~-]{1,64}$/);
const initReply = z.looseObject({ publish_id: publishId, upload_url: z.string().max(256) });

export interface Opened {
  readonly publishId: string;
  readonly uploadUrl: URL;
}

export interface Upload {
  readonly ctx: PublishContext;
  readonly mime: string;
  readonly bytes: Uint8Array;
  readonly plan: ChunkPlan;
}

function uploadTarget(raw: string): URL {
  const url = URL.canParse(raw) ? new URL(raw) : undefined;
  if (url?.protocol !== 'https:' || url.hostname !== UPLOAD_HOST || url.username !== '')
    throw permanent('upload_url_invalid');
  return url;
}

export async function initUpload(
  ctx: PublishContext,
  token: string,
  postInfo: Readonly<Record<string, unknown>>,
  plan: ChunkPlan,
): Promise<Opened> {
  await ctx.step('init');
  const reply = await callApi(ctx, 'private', {
    path: '/post/publish/video/init/',
    token,
    body: {
      post_info: postInfo,
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: plan.videoSize,
        chunk_size: plan.chunkSize,
        total_chunk_count: plan.ranges.length,
      },
    },
    schema: initReply,
  });
  return { publishId: reply.publish_id, uploadUrl: uploadTarget(reply.upload_url) };
}

async function putChunk(upload: Upload, url: URL, range: ByteRange): Promise<number> {
  const { ctx, mime, bytes, plan } = upload;
  const response = await send(ctx, 'public', url, {
    method: 'PUT',
    headers: {
      'Content-Type': mime,
      'Content-Range': `bytes ${range.start}-${range.end - 1}/${plan.videoSize}`,
    },
    body: bytes.subarray(range.start, range.end),
    timeoutMs: BASE_TIMEOUT_MS + Math.ceil((range.end - range.start) / BYTES_PER_MS),
  });
  return response.status;
}

export async function sendChunks(upload: Upload, url: URL): Promise<void> {
  const { ranges } = upload.plan;
  for (const [index, range] of ranges.entries()) {
    const status = await putChunk(upload, url, range);
    const last = index === ranges.length - 1;
    if (last && status === 201) return;
    if (last || status !== 206)
      throw new ProviderFailure({ kind: 'ambiguous', detail: `upload_http_${status}` });
  }
}
