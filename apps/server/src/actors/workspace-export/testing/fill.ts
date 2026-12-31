import { randomBytes, randomUUID } from 'node:crypto';
import type { Actor, Database, TenantDb } from '@kronaut/db';
import { sql } from 'kysely';

const CLI: Actor = { kind: 'cli' };
const OWN_ROWS = new Set(['memberships', 'workspace_exports']);

interface Column {
  readonly name: string;
  readonly type: string;
  readonly choice: string | null;
}

interface Table {
  readonly name: string;
  readonly columns: readonly Column[];
}

async function tenantTables(trx: TenantDb): Promise<readonly Table[]> {
  const { rows } = await sql<Table>`
    select c.relname as name,
           json_agg(json_build_object(
             'name', a.attname,
             'type', format_type(coalesce(nullif(t.typbasetype, 0), t.oid), null),
             'choice', case when t.typtype = 'd' then t.typname else (
               select (regexp_match(pg_get_constraintdef(k.oid), 'ANY \\(ARRAY\\[''([^'']+)'''))[1]
                 from pg_constraint k
                where k.conrelid = c.oid and k.contype = 'c' and k.conkey = array[a.attnum]
                  and pg_get_constraintdef(k.oid) like '%= ANY (ARRAY[%' limit 1) end)
             order by a.attnum) as columns
      from pg_class c
      join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
                         and a.attgenerated = ''
      join pg_type t on t.oid = a.atttypid
     where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
       and not c.relispartition
     group by c.relname
    having bool_or(a.attname = 'workspace_id')
     order by c.relname
  `.execute(trx);
  return rows;
}

const HEX_64 = () => randomBytes(32).toString('hex');
const DOMAINS: Readonly<Record<string, unknown>> = { iana_tz: 'Europe/Prague', bcp47: 'cs' };

const CHOSEN: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  account_daily_metrics: { metric: 'followers' },
  access_grants: {
    oauth_client_id: null,
    oauth_redirect_origin: null,
    oauth_client_host: null,
    scopes: ['posts:read'],
  },
  access_scopes: { grant_id: null, location_id: null, social_account_id: null },
  approval_decisions: { review_link_id: null, reviewer_email_normalized: null },
  approval_policies: { stages: 1 },
  approval_requests: { state: 'voided', requested_by_grant_id: null },
  assistant_runs: { month: '2026-12-01', state: 'done' },
  assistant_settings: { company: 'anthropic' },
  audience_comments: {
    parent_id: null,
    remote_key: () => randomBytes(32),
    emptied_at: null,
    emptied_reason: null,
  },
  audience_reads: { record_key: () => randomBytes(32) },
  audit_events: { actor_kind: 'grant', action: 'post.created', ip_prefix: '203.0.113.0' },
  brand_images: { layout: 'quote', format: 'square', photo_id: null },
  brand_logos: { storage_key: () => `${HEX_64()}.png` },
  brand_styles: {
    colour_main: '#112233',
    colour_accent: '#445566',
    colour_light: '#ffffff',
    colour_dark: '#000000',
    heading_font: 'inter',
    text_font: 'inter',
  },
  brands: { slug: 'brand', website_url: 'https://brand.example.test' },
  channel_connects: {
    step: 'callback',
    provider: 'mastodon',
    token_hash: () => randomBytes(32),
    session_hash: () => randomBytes(32),
  },
  comments: {
    author_grant_id: null,
    review_link_id: null,
    variant_id: null,
    item_id: null,
    item_media_id: null,
    reviewer_verified_at: null,
  },
  destination_items: { position: 1, role: 'comment' },
  destination_resends: { position: 1, media: '[]' },
  destination_sends: { position: 1, role: 'comment', state: 'open', basis: null, media: '[]' },
  evergreen_posts: { owner_grant_id: null, state: 'removed' },
  grant_tokens: { family_id: null, key_id: () => randomBytes(8).toString('hex') },
  link_shorteners: { base_url: 'https://api.dub.co' },
  locations: { landing_url: 'https://place.example.test' },
  media_assets: {
    state: 'ready',
    kind: 'video',
    rejected_reason: null,
    original_purged_at: null,
    mime: 'video/mp4',
    storage_key: HEX_64,
  },
  media_renditions: { storage_key: () => `${HEX_64()}.jpg` },
  media_imports: { state: 'failed', url: null },
  notifications: { kind: 'post.failed' },
  oauth_codes: { code_challenge: 'c'.repeat(43), scopes: ['posts:read'] },
  post_destinations: {
    state: 'draft',
    approval_request_id: null,
    standing_approval_id: null,
    lease_until: null,
    claimed_attempt_id: null,
    source_group_id: null,
    scheduled_by_grant_id: null,
    publish_type: 'post',
  },
  post_revisions: { created_by_grant_id: null },
  post_series: { owner_grant_id: null },
  post_variants: { is_default: false },
  posts: { schedule_mode: 'instant' },
  provider_apps: { provider: 'mastodon', instance_host: '', bot_username: 'export_bot' },
  review_links: { expires_at: () => new Date(Date.now() + 86_400_000) },
  rss_feeds: { state: 'paused' },
  rss_items: { outcome: 'fetching_media', error_code: null, key: () => randomBytes(32) },
  short_links: {
    state: 'failed',
    short_url: null,
    error_code: 'link_failed',
    url_sha256: () => randomBytes(32),
  },
  social_accounts: { provider: 'mastodon', account_kind: 'profile' },
  standing_approvals: {
    window_start: () => new Date(Date.now() + 60_000),
    window_end: () => new Date(Date.now() + 120_000),
  },
  variant_items: { position: 1, role: 'comment' },
  webhook_endpoints: { events: ['destination.published'], url: 'https://hook.example.test/a' },
};

function markOf(label: string, table: string, column: string): string {
  return `${label}:${table}.${column}`;
}

function valueFor(mark: string, column: Column): unknown {
  if (column.choice !== null && column.choice !== 'hash32') {
    return DOMAINS[column.choice] ?? column.choice;
  }
  switch (column.type) {
    case 'uuid':
      return randomUUID();
    case 'text':
      return mark;
    case 'text[]':
      return [mark];
    case 'uuid[]':
      return [randomUUID()];
    case 'jsonb':
      return JSON.stringify({ mark });
    case 'bytea':
      return column.choice === 'hash32' ? randomBytes(32) : Buffer.from(mark);
    case 'boolean':
      return true;
    case 'date':
      return '2026-10-21';
    case 'time without time zone':
      return '09:30';
    case 'timestamp without time zone':
      return '2026-10-21 09:30';
    case 'timestamp with time zone':
      return new Date();
    default:
      return 1;
  }
}

export interface Target {
  readonly label: string;
  readonly workspaceId: string;
}

export type Filled = ReadonlyMap<string, Readonly<Record<string, unknown>>>;

function rowFor({ name, columns }: Table, { label, workspaceId }: Target): Record<string, unknown> {
  const values = columns.map((column): [string, unknown] => {
    if (column.name === 'workspace_id') return [column.name, workspaceId];
    const chosen = CHOSEN[name]?.[column.name];
    if (typeof chosen === 'function') return [column.name, chosen()];
    if (chosen !== undefined) return [column.name, chosen];
    return [column.name, valueFor(markOf(label, name, column.name), column)];
  });
  return Object.fromEntries(values);
}

export async function fillTenantTables(owner: Database, target: Target): Promise<Filled> {
  return await owner.withActor(CLI, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    const filled = new Map<string, Record<string, unknown>>();
    for (const table of await tenantTables(trx)) {
      if (OWN_ROWS.has(table.name)) continue;
      const row = rowFor(table, target);
      const columns = Object.keys(row).map((column) => sql.ref(column));
      const values = Object.values(row).map((value) => sql`${value}`);
      await sql`
        insert into ${sql.table(table.name)} (${sql.join(columns)}) values (${sql.join(values)})
      `.execute(trx);
      filled.set(table.name, row);
    }
    return filled;
  });
}
