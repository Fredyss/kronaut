import type { Actor, Database } from '@kronaut/db';
import { withoutSecrets } from '../../base/broker/secrets.ts';
import { classifyShortenerFailure, ShortenerFailed } from '../../records/short-links/failure.ts';
import type { Shortener } from '../../records/short-links/shortener.ts';
import { dubExternalId } from '../../records/short-links/target.ts';
import {
  type LinkOutcome,
  type LinkScope,
  type PendingLink,
  pendingLinks,
  recordLinks,
  settleLink,
} from './links.ts';
import { type OpenDeps, openShortener } from './open.ts';
import { loadShortener, type StoredShortener } from './sealed.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface ShortLinkDeps extends OpenDeps {
  readonly db: Database;
}

export interface LinkRequest extends LinkScope {
  readonly source: string;
  readonly links: readonly string[];
  readonly signal?: AbortSignal | undefined;
}

interface Loaded {
  readonly stored: StoredShortener;
  readonly pending: readonly PendingLink[];
}

function load(deps: ShortLinkDeps, request: LinkRequest): Promise<Loaded | null> {
  return deps.db.withTenant(request.workspaceId, SYSTEM, async (trx) => {
    const stored = await loadShortener(trx, request.workspaceId);
    if (stored === null) return null;
    await recordLinks(trx, request, request.source, request.links);
    return { stored, pending: await pendingLinks(trx, request) };
  });
}

async function shorten(
  shortener: Shortener | null,
  request: LinkRequest,
  { stored, link }: { readonly stored: StoredShortener; readonly link: PendingLink },
): Promise<LinkOutcome> {
  if (shortener === null) return { kind: 'failed', failure: new ShortenerFailed('unauthorized') };
  const externalId =
    stored.provider === 'dub' ? dubExternalId(request.destinationId, link.url_sha256) : undefined;
  try {
    const made = await shortener.create(link.target, externalId);
    // The app reads both columns, and the shortener could repeat its key in them.
    const shown = withoutSecrets(made);
    if (shown.shortUrl !== made.shortUrl || shown.linkId !== made.linkId) {
      throw new ShortenerFailed('invalid_response');
    }
    return { kind: 'ready', link: made };
  } catch (error) {
    return { kind: 'failed', failure: classifyShortenerFailure(error, request.signal) };
  }
}

export async function createLinks(deps: ShortLinkDeps, request: LinkRequest): Promise<number> {
  const loaded = await load(deps, request);
  if (loaded === null || loaded.pending.length === 0) return 0;
  const { stored, pending } = loaded;
  const shortener = openShortener(deps, request.workspaceId, stored, request.signal);
  let left = 0;
  for (const link of pending) {
    if (request.signal?.aborted === true) {
      left++;
      continue;
    }
    const outcome = await shorten(shortener, request, { stored, link });
    const stays = await deps.db.withTenant(request.workspaceId, SYSTEM, (trx) =>
      settleLink(trx, request, link.url_sha256, outcome),
    );
    if (stays) left++;
  }
  return left;
}
