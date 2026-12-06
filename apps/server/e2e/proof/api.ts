import { type APIRequestContext, request } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { type AccessToken, apiHeaders, ConfigError, isAccessLogin } from './headers.ts';
import type { ApprovedRequest, RunPost } from './verdict.ts';

export type ApiConfig = {
  readonly baseUrl: string;
  readonly workspaceId: string;
  readonly key: string;
  readonly access: AccessToken | null;
};

const ListPage = z.object({ items: z.array(z.object({ id: z.string() })) });

const Items = z.array(z.looseObject({ role: z.string(), media: z.array(z.unknown()) }));

const FullPost = z.looseObject({
  id: z.string(),
  scheduleMode: z.string(),
  items: Items,
  variants: z.array(z.looseObject({ items: Items })),
  destinations: z.array(
    z.looseObject({
      id: z.string(),
      provider: z.string(),
      state: z.string(),
      scheduledAt: z.string().nullable(),
      frozenAt: z.string().nullable(),
      remoteUrl: z.string().nullable(),
      standingApprovalId: z.string().nullable(),
      variant: z.number().int().nullable(),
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

async function getJson(api: APIRequestContext, path: string): Promise<unknown> {
  const response = await api.get(path);
  if (isAccessLogin(response.url(), response.headers()['content-type'] ?? '')) {
    throw new ConfigError(
      `GET ${path} reached the Cloudflare Access login page; set CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET`,
    );
  }
  if (!response.ok()) throw new Error(`GET ${path} answered ${response.status()}`);
  return response.json();
}

type Post = z.infer<typeof FullPost>;

function mediaOf(post: Post, variant: number | null): number {
  const items = variant === null ? post.items : (post.variants[variant]?.items ?? []);
  return items.reduce((sum, item) => sum + item.media.length, 0);
}

function toRunPost(post: Post): RunPost {
  const destinations = post.destinations.map(
    ({ id, provider, state, scheduledAt, frozenAt, remoteUrl, standingApprovalId, variant }) => ({
      id,
      provider,
      state,
      scheduledAt,
      frozenAt,
      remoteUrl,
      standingApprovalId,
      mediaCount: mediaOf(post, variant),
    }),
  );
  return { id: post.id, scheduleMode: post.scheduleMode, destinations };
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
    extraHTTPHeaders: apiHeaders(config.key, config.access),
  });
  try {
    const base = `/v1/workspaces/${config.workspaceId}/posts`;
    const from = Temporal.Instant.from(since);
    const window = new URLSearchParams({
      from: from.toString(),
      to: from.add({ hours: 24 }).toString(),
    });
    const page = ListPage.parse(await getJson(api, `${base}?${window}`));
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
