import {
  type AudienceInput,
  type AudienceRead,
  type AudienceReply,
  type AudienceThread,
  type BaseContext,
  isProviderFailure,
  ProviderFailure,
} from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { NOT_FOUND } from '../_kit/analytics.ts';
import { permanent, toProviderFailure } from '../_kit/failure.ts';
import { graphId } from '../_kit/meta-container-state.ts';
import { graphGet } from '../_kit/meta-graph.ts';
import { COMMENTS_SCOPE, GRAPH_VERSION, graphUrl } from './oauth.ts';
import type { InstagramCredentials } from './runtime.ts';

const PAGE = 50;
const MAX_PAGES = 4;
const REPLY_FIELDS = 'id,text,timestamp,username,from';
const FIELDS = `${REPLY_FIELDS},replies.limit(${PAGE}){${REPLY_FIELDS}}`;
// "Object does not exist, cannot be loaded due to missing permissions".
const NO_SUCH_OBJECT = '100/33';
// Codes 3, 10 and 200 to 299, with or without a subcode.
const PERMISSION_DENIED = /^(?:3|10|2\d\d)(?:\/|$)/;

const paging = z.looseObject({
  cursors: z.looseObject({ after: z.string().min(1).optional() }).optional(),
  next: z.string().optional(),
});

const reply = z.looseObject({
  id: graphId,
  text: z.string().nullish(),
  timestamp: z.string().transform((value, ctx) => {
    try {
      return Temporal.Instant.from(value);
    } catch {
      ctx.addIssue({ code: 'custom', message: 'not a time' });
      return z.NEVER;
    }
  }),
  username: z.string().nullish(),
  from: z.looseObject({ id: z.string().nullish(), username: z.string().nullish() }).nullish(),
});

const thread = reply.extend({
  replies: z.looseObject({ data: z.array(reply), paging: paging.optional() }).optional(),
});

const page = z.looseObject({ data: z.array(thread), paging: paging.optional() });

type Input = AudienceInput<InstagramCredentials>;
type Page = z.output<typeof page>;

function goesOn({ data, paging: at }: Page): boolean {
  return at?.next !== undefined || data.length >= PAGE;
}

function isOwn(input: Input, id: string | undefined, name: string | undefined): boolean {
  const { providerAccountId, handle } = input.account;
  if (id !== undefined && (id === providerAccountId || id === input.credentials.userId))
    return true;
  return name !== undefined && name.toLowerCase() === handle?.toLowerCase();
}

function toReply(input: Input, found: z.output<typeof reply>): AudienceReply {
  const authorId = found.from?.id ?? undefined;
  const authorName = found.username ?? found.from?.username ?? undefined;
  return {
    id: found.id,
    own: isOwn(input, authorId, authorName),
    ...(authorId === undefined ? {} : { authorId }),
    ...(authorName === undefined ? {} : { authorName }),
    text: found.text ?? '',
    writtenAt: found.timestamp,
  };
}

function toThread(input: Input, found: z.output<typeof thread>): AudienceThread {
  const { data = [], paging: at } = found.replies ?? {};
  return {
    ...toReply(input, found),
    replies: data.map((one) => toReply(input, one)),
    moreReplies: at?.next !== undefined || data.length >= PAGE,
  };
}

function refusalOf(error: unknown): string | undefined {
  if (!isProviderFailure(error) || error.error.kind !== 'permanent') return undefined;
  return error.error.detail;
}

function denied(error: unknown): ProviderFailure | undefined {
  const refusal = refusalOf(error);
  return refusal !== undefined && PERMISSION_DENIED.test(refusal)
    ? permanent('comments_permission_missing', refusal)
    : undefined;
}

// Without a permission the network says the same as for a post that is gone, so the post itself is asked for.
async function whyUnreadable(ctx: BaseContext, input: Input): Promise<ProviderFailure> {
  const url = graphUrl(`/${GRAPH_VERSION}/${input.remoteId}`, {
    fields: 'id',
    access_token: input.credentials.accessToken,
  });
  try {
    await graphGet(ctx, 'none', url, z.looseObject({ id: graphId }));
  } catch (error) {
    return refusalOf(error) === NO_SUCH_OBJECT
      ? new ProviderFailure(NOT_FOUND)
      : (denied(error) ?? toProviderFailure(error, 'none'));
  }
  return permanent('comments_permission_missing', NO_SUCH_OBJECT);
}

async function readPage(ctx: BaseContext, input: Input, after: string | undefined): Promise<Page> {
  const url = graphUrl(`/${GRAPH_VERSION}/${input.remoteId}/comments`, {
    fields: FIELDS,
    limit: String(PAGE),
    ...(after === undefined ? {} : { after }),
    access_token: input.credentials.accessToken,
  });
  try {
    return await graphGet(ctx, 'none', url, page);
  } catch (error) {
    if (refusalOf(error) === NO_SUCH_OBJECT) throw await whyUnreadable(ctx, input);
    throw denied(error) ?? error;
  }
}

export async function readMediaComments(ctx: BaseContext, input: Input): Promise<AudienceRead> {
  if (!graphId.safeParse(input.remoteId).success) throw permanent('remote_id_invalid');
  if (!input.credentials.scopes.includes(COMMENTS_SCOPE))
    throw permanent('comments_permission_missing');
  const threads: AudienceThread[] = [];
  let after: string | undefined;
  for (let pages = 0; pages < MAX_PAGES; pages++) {
    let found: Page;
    try {
      found = await readPage(ctx, input, after);
    } catch (error) {
      if (pages === 0) throw error;
      return { threads, more: false, stoppedBy: toProviderFailure(error, 'none').error };
    }
    threads.push(...found.data.map((one) => toThread(input, one)));
    if (!goesOn(found)) return { threads, more: false };
    after = found.paging?.cursors?.after;
    // A full page without a way to the next one may be the last one or not, so the rest isn't taken as missing.
    if (after === undefined) return { threads, more: true };
  }
  return { threads, more: true };
}
