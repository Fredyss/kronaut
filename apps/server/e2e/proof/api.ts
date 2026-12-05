import { type APIRequestContext, request } from '@playwright/test';
import * as z from 'zod';
import type { ApprovedRequest, RunPost } from './verdict.ts';

export type ApiConfig = {
  readonly baseUrl: string;
  readonly workspaceId: string;
  readonly key: string;
};

const ListPage = z.object({ items: z.array(z.object({ id: z.string() })) });

const FullPost = z.looseObject({
  id: z.string(),
  createdAt: z.string(),
  items: z.array(z.looseObject({ role: z.string(), media: z.array(z.unknown()) })),
  variants: z.unknown(),
  destinations: z.array(
    z.looseObject({
      id: z.string(),
      provider: z.string(),
      state: z.string(),
      scheduledAt: z.string().nullable(),
      remoteUrl: z.string().nullable(),
      standingApprovalId: z.string().nullable(),
    }),
  ),
});

const Requests = z.object({
  items: z.array(
    z.looseObject({
      state: z.string(),
      destinations: z.array(z.looseObject({ destinationId: z.string() })),
      decisions: z.array(z.object({ decision: z.string(), userId: z.string().nullable() })),
    }),
  ),
});

const DAY_MS = 86_400_000;

async function getJson(api: APIRequestContext, path: string): Promise<unknown> {
  const response = await api.get(path);
  if (!response.ok()) throw new Error(`GET ${path} answered ${response.status()}`);
  return response.json();
}

function toRunPost(post: z.infer<typeof FullPost>): RunPost {
  const mediaCount = post.items.reduce((sum, item) => sum + item.media.length, 0);
  const destinations = post.destinations.map(
    ({ id, provider, state, scheduledAt, remoteUrl, standingApprovalId }) => ({
      id,
      provider,
      state,
      scheduledAt,
      remoteUrl,
      standingApprovalId,
    }),
  );
  return { id: post.id, createdAt: post.createdAt, mediaCount, destinations };
}

function toApproved(body: unknown): ApprovedRequest[] {
  return Requests.parse(body)
    .items.filter((r) => r.state === 'approved')
    .map((r) => ({
      destinationIds: r.destinations.map((d) => d.destinationId),
      approvedBy: r.decisions.find((d) => d.decision === 'approve')?.userId ?? null,
    }));
}

export type RunRecord = { readonly posts: RunPost[]; readonly approved: ApprovedRequest[] };

export async function readRun(config: ApiConfig, token: string, since: string): Promise<RunRecord> {
  const api = await request.newContext({
    baseURL: config.baseUrl,
    extraHTTPHeaders: { authorization: `Bearer ${config.key}` },
  });
  try {
    const base = `/v1/workspaces/${config.workspaceId}/posts`;
    const to = new Date(Date.parse(since) + DAY_MS).toISOString();
    const page = ListPage.parse(await getJson(api, `${base}?from=${since}&to=${to}`));
    const posts: RunPost[] = [];
    const approved: ApprovedRequest[] = [];
    for (const { id } of page.items) {
      const post = FullPost.parse(await getJson(api, `${base}/${id}`));
      if (!JSON.stringify([post.items, post.variants]).includes(token)) continue;
      posts.push(toRunPost(post));
      approved.push(...toApproved(await getJson(api, `${base}/${id}/approval-requests`)));
    }
    return { posts, approved };
  } finally {
    await api.dispose();
  }
}
