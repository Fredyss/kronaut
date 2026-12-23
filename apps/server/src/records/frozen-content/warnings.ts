import { domainToUnicode } from 'node:url';
import {
  type ContentWarnings,
  canonicalizeDoc,
  contentWarnings,
  isSuspicious,
  LINK_REASONS,
  toPlainText,
} from '@kronaut/compose';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import {
  type ItemSnapshot,
  parseSnapshot,
  type ResolvedDestination,
  type RevisionSnapshot,
  resolveDestination,
} from './snapshot.ts';

export const RequestWarningsSchema = z.object({
  complete: z
    .boolean()
    .describe(
      'False when the frozen content of a destination could not be read, so these warnings miss it.',
    ),
  hiddenCharacters: z
    .number()
    .int()
    .nonnegative()
    .describe('How many characters of the text a reader cannot see.'),
  hiddenText: z
    .string()
    .nullable()
    .describe('The text spelled in invisible tag characters, when there is any.'),
  textDirection: z
    .boolean()
    .describe('Whether control characters can show the text in another order than it is written.'),
  links: z
    .array(
      z.object({
        host: z.string().describe('The host the link leads to, in its ASCII form.'),
        typed: z
          .string()
          .nullable()
          .describe('The host as written in the text, when it differs from host.'),
        reasons: z
          .array(z.enum(LINK_REASONS))
          .describe('Why the link looks suspicious; empty when nothing about it does.'),
      }),
    )
    .describe('Every host the content links to, the suspicious ones first.'),
});

export const ReviewerWarningsSchema = RequestWarningsSchema.extend({
  settings: z
    .boolean()
    .describe(
      'Whether the network settings, which a reviewer never sees (ADR-0090), hold a link, hidden characters or direction controls.',
    ),
});

type MemberWarnings = ContentWarnings & { readonly complete: boolean };
type ReviewerWarnings = MemberWarnings & { readonly settings: boolean };

interface Texts {
  readonly content: string[];
  readonly settings: string[];
}

export interface RequestTexts extends Texts {
  readonly complete: boolean;
}

function requestedDestinations(trx: TenantDb, workspaceId: string, requestIds: readonly string[]) {
  return trx
    .selectFrom('approval_requests as r')
    .innerJoin('approval_request_destinations as ard', (join) =>
      join.onRef('ard.workspace_id', '=', 'r.workspace_id').onRef('ard.request_id', '=', 'r.id'),
    )
    .innerJoin('post_destinations as d', (join) =>
      join
        .onRef('d.workspace_id', '=', 'ard.workspace_id')
        .onRef('d.id', '=', 'ard.destination_id'),
    )
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'd.workspace_id').onRef('a.id', '=', 'd.social_account_id'),
    )
    .select(['r.id', 'd.social_account_id', 'd.publish_type'])
    .where('r.workspace_id', '=', workspaceId)
    .where('r.id', 'in', requestIds)
    .orderBy('a.created_at')
    .orderBy('a.id')
    .orderBy('d.publish_type')
    .execute();
}

function requestedRevisions(trx: TenantDb, workspaceId: string, requestIds: readonly string[]) {
  return trx
    .selectFrom('approval_requests as r')
    .innerJoin('post_revisions as v', (join) =>
      join
        .onRef('v.workspace_id', '=', 'r.workspace_id')
        .onRef('v.post_id', '=', 'r.post_id')
        .onRef('v.post_version', '=', 'r.post_version'),
    )
    .select(['r.id', 'v.snapshot'])
    .where('r.workspace_id', '=', workspaceId)
    .where('r.id', 'in', requestIds)
    .execute();
}

type DestinationRow = Awaited<ReturnType<typeof requestedDestinations>>[number];

// A provider reads a settings link with the URL parser, which accepts forms that text never turns into a link.
function asParsedUrl(value: string): string[] {
  const url = URL.parse(value);
  if (url?.protocol !== 'https:' && url?.protocol !== 'http:') return [];
  const user = url.username === '' && url.password === '' ? '' : `${url.username}:${url.password}@`;
  return [`${url.protocol}//${user}${domainToUnicode(url.hostname)}/`];
}

function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value, ...asParsedUrl(value)];
  if (typeof value !== 'object' || value === null) return [];
  return Object.values(value).flatMap(stringsIn);
}

function plainText(doc: unknown, docSchemaV: number): string {
  return toPlainText(canonicalizeDoc(doc, docSchemaV));
}

// The signature is read apart from the text, so channels that differ only in it share one text to scan.
function itemTexts(item: ItemSnapshot, signature: unknown): string[] {
  const text = plainText(item.doc, item.docSchemaV);
  const signed = signature !== undefined && item.role === 'main' && text.trim() !== '';
  return [
    text,
    ...(signed ? [plainText(signature, item.docSchemaV)] : []),
    ...item.media.flatMap((media) => (media.altText === null ? [] : [media.altText])),
  ];
}

function textsOf({ variant, destination }: ResolvedDestination): Texts {
  return {
    content: [...variant.items]
      .sort((a, b) => a.position - b.position)
      .flatMap((item) => itemTexts(item, destination.signature)),
    settings: stringsIn(destination.settings),
  };
}

function snapshotOf(stored: unknown): RevisionSnapshot | null {
  try {
    return parseSnapshot(stored);
  } catch {
    return null;
  }
}

function readTexts(snapshot: RevisionSnapshot | null, row: DestinationRow): Texts | null {
  if (snapshot === null) return null;
  try {
    return textsOf(
      resolveDestination(snapshot, {
        socialAccountId: row.social_account_id,
        publishType: row.publish_type,
      }),
    );
  } catch {
    return null;
  }
}

function joined(read: readonly (Texts | null)[]): RequestTexts {
  const texts = read.filter((entry) => entry !== null);
  return {
    complete: texts.length > 0 && texts.length === read.length,
    content: texts.flatMap((entry) => entry.content),
    settings: texts.flatMap((entry) => entry.settings),
  };
}

export function memberWarnings({ complete, content, settings }: RequestTexts): MemberWarnings {
  return { complete, ...contentWarnings([...content, ...settings]) };
}

export function reviewerWarnings({ complete, content, settings }: RequestTexts): ReviewerWarnings {
  const unseen = contentWarnings(settings);
  return {
    complete,
    ...contentWarnings(content),
    settings: isSuspicious(unseen) || unseen.links.length > 0,
  };
}

// Reads the revision each request was opened on, because that is the content its approval binds (ADR-0010).
export async function loadRequestTexts(
  trx: TenantDb,
  workspaceId: string,
  requestIds: readonly string[],
): Promise<Map<string, RequestTexts>> {
  if (requestIds.length === 0) return new Map();
  const destinations = await requestedDestinations(trx, workspaceId, requestIds);
  const revisions = await requestedRevisions(trx, workspaceId, requestIds);
  return new Map(
    requestIds.map((id) => {
      const snapshot = snapshotOf(revisions.find((row) => row.id === id)?.snapshot);
      const own = destinations.filter((row) => row.id === id);
      return [id, joined(own.map((row) => readTexts(snapshot, row)))];
    }),
  );
}
