import { decodePublicId } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { expect } from 'vitest';
import {
  type Auth,
  app,
  BASE,
  CLI,
  call,
  db,
  mailbox,
  owner,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import type { ReviewLinkDto } from '../store.ts';

export type Made = ReviewLinkDto & { readonly token: string; readonly invited: boolean };

export interface LinkOptions {
  readonly inviteeEmail?: string;
  readonly canDecide?: boolean;
  readonly canComment?: boolean;
  readonly inviteeName?: string;
  readonly language?: 'en' | 'sk' | 'cs';
}

export async function makeLink(
  auth: Auth,
  postIds: readonly string[],
  options: LinkOptions = {},
): Promise<Made> {
  const expiresAt = Temporal.Now.instant()
    .add({ hours: 24 * 7 })
    .toString();
  const body = {
    postIds,
    inviteeEmail: 'client@outside.test',
    canDecide: true,
    expiresAt,
    ...options,
  };
  const response = await call('POST', 'review-links', auth, body);
  expect(response.status).toBe(201);
  return (await response.json()) as Made;
}

export function linkIdOf(made: { readonly id: string }): string {
  return decodePublicId('reviewLink', made.id) ?? '';
}

export async function openLink(token: string): Promise<Response> {
  return await app.request(`${BASE}/v1/review/open`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ token }),
  });
}

export async function opened(token: string): Promise<string> {
  const response = await openLink(token);
  expect(response.status).toBe(204);
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  expect(cookie).toMatch(/^__Host-kronaut_review=kro_rvs_/);
  return cookie;
}

export interface ReviewerCall {
  readonly cookie: string;
  readonly path: string;
  readonly body?: unknown;
  readonly origin?: string;
}

export async function asReviewer(method: string, call: ReviewerCall): Promise<Response> {
  const headers: Record<string, string> = { cookie: call.cookie, origin: call.origin ?? BASE };
  if (call.body !== undefined) headers['content-type'] = 'application/json';
  return await app.request(`${BASE}/v1/review/${call.path}`, {
    method,
    headers,
    ...(call.body === undefined ? {} : { body: JSON.stringify(call.body) }),
  });
}

export function lastCode(to: string): string {
  const sent = mailbox.filter((message) => message.to === to).at(-1);
  const code = /\b(\d{6})\b/.exec(sent?.text ?? '')?.[1];
  if (code === undefined) throw new Error(`no code was mailed to ${to}`);
  return code;
}

export async function verified(made: Made, to = 'client@outside.test'): Promise<string> {
  const cookie = await opened(made.token);
  expect((await asReviewer('POST', { cookie, path: 'code' })).status).toBe(204);
  const body = { code: lastCode(to) };
  expect((await asReviewer('POST', { cookie, path: 'code/verify', body })).status).toBe(204);
  return cookie;
}

export async function allowReviewers(allowed: boolean): Promise<void> {
  await owner.withActor(CLI, (trx) =>
    trx
      .updateTable('approval_policies')
      .set({ allow_reviewer_links: allowed })
      .where('workspace_id', '=', workspaceId)
      .where('brand_id', 'is', null)
      .execute(),
  );
}

export async function verifiedHoursAgo(made: Made, hours: number): Promise<void> {
  const id = linkIdOf(made);
  const updated = await db.withTenant(workspaceId, { kind: 'reviewer', id }, (trx) =>
    trx
      .updateTable('review_sessions')
      .set({ verified_at: new Date(Date.now() - hours * 3_600_000) })
      .where('review_link_id', '=', id)
      .executeTakeFirst(),
  );
  expect(Number(updated.numUpdatedRows)).toBeGreaterThan(0);
}

export function auditActionsOf(made: Made) {
  return owner.withActor(CLI, async (trx) => {
    const rows = await trx
      .selectFrom('audit_events')
      .select(['action', 'actor_kind', 'surface'])
      .where('resource_id', '=', linkIdOf(made))
      .orderBy('occurred_at')
      .orderBy('id')
      .execute();
    return rows;
  });
}
