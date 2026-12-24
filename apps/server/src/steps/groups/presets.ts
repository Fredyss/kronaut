import { canonicalJson } from '@kronaut/compose';
import type { TenantDb } from '@kronaut/db';
import { requireSavedText } from '../../access/channels/signature-read.ts';
import { HttpError, type IssueDetail } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { auditGroup, type GroupRef } from './audit.ts';
import { lockPair, type MemberRef } from './members.ts';
import { type GroupRow, lockGroup, readGroup } from './store.ts';

type Settings = Readonly<Record<string, unknown>>;

export async function setSavedText(
  trx: TenantDb,
  ctx: RequestContext,
  ref: GroupRef,
  value: string | null,
): Promise<GroupRow> {
  // The text is locked before the group, in the order a text delete takes them, so the two can't deadlock.
  const savedTextId = value === null ? null : await requireSavedText(trx, ref.workspaceId, value);
  const current = await lockGroup(trx, ref);
  if (savedTextId === current.saved_text_id) return await readGroup(trx, ref);
  await trx
    .updateTable('account_groups')
    .set({ saved_text_id: savedTextId })
    .where('workspace_id', '=', ref.workspaceId)
    .where('id', '=', ref.groupId)
    .execute();
  await auditGroup(trx, ctx, {
    ref,
    action: 'account_group.saved_text_updated',
    args: { saved_text_id: savedTextId },
  });
  return await readGroup(trx, ref);
}

function refusedSettings(details: readonly IssueDetail[]): HttpError {
  return new HttpError('unprocessable', 'The channel settings could not be saved.', { details });
}

// null clears a field, so only the other fields are checked against the provider's schema.
function checkedChange(providers: ProviderRegistry, provider: string, sent: Settings): Settings {
  const fields = Object.keys(sent);
  if (fields.length === 0) return {};
  const manifest = providers.get(provider)?.manifest;
  const allowed = manifest?.presetSettings ?? [];
  const refused = fields.filter((field) => !allowed.includes(field));
  if (manifest === undefined || refused.length > 0) {
    throw refusedSettings(
      refused.map((field) => ({ path: `body.settings.${field}`, code: 'unsupported' })),
    );
  }
  const set = Object.fromEntries(Object.entries(sent).filter(([, value]) => value !== null));
  const parsed = manifest.settings.safeParse(set);
  if (!parsed.success) {
    throw refusedSettings(
      parsed.error.issues.map((issue) => ({
        path: ['body.settings', ...issue.path.map(String)].join('.'),
        code: issue.code,
      })),
    );
  }
  const values = parsed.data as Settings;
  return Object.fromEntries(
    fields.map((field) => [field, Object.hasOwn(set, field) ? values[field] : null]),
  );
}

function merged(stored: Settings, change: Settings): Settings {
  const next = { ...stored, ...change };
  return Object.fromEntries(Object.entries(next).filter(([, value]) => value !== null));
}

interface SettingsChange {
  readonly ref: MemberRef;
  readonly providers: ProviderRegistry;
  readonly settings: Settings;
}

export async function updateChannelSettings(
  trx: TenantDb,
  ctx: RequestContext,
  { ref, providers, settings }: SettingsChange,
): Promise<GroupRow> {
  const { provider } = await lockPair(trx, ref);
  const member = await trx
    .selectFrom('account_group_members')
    .select('settings')
    .where('workspace_id', '=', ref.workspaceId)
    .where('group_id', '=', ref.groupId)
    .where('social_account_id', '=', ref.accountId)
    .forNoKeyUpdate()
    .executeTakeFirst();
  if (member === undefined) throw new HttpError('not_found', 'The channel is not in this group.');
  const stored = (member.settings ?? {}) as Settings;
  const change = checkedChange(providers, provider, settings);
  const next = merged(stored, change);
  if (canonicalJson(next) === canonicalJson(stored)) {
    return await readGroup(trx, ref);
  }
  await trx
    .updateTable('account_group_members')
    .set({ settings: Object.keys(next).length === 0 ? null : JSON.stringify(next) })
    .where('workspace_id', '=', ref.workspaceId)
    .where('group_id', '=', ref.groupId)
    .where('social_account_id', '=', ref.accountId)
    .execute();
  await auditGroup(trx, ctx, {
    ref,
    action: 'account_group.channel_settings_updated',
    accountIds: [ref.accountId],
    args: { fields: Object.keys(change) },
  });
  return await readGroup(trx, ref);
}
