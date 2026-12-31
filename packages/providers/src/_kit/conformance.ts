import { isDeepStrictEqual } from 'node:util';
import {
  analyticsScheduleOf,
  type ConnectPath,
  isChatRuntime,
  type PostTypeSpec,
  type ProviderManifest,
  type ProviderRuntime,
  type RegistrationKind,
  SETUP_CAVEAT_KINDS,
} from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';

const MAX_PULLS = 6;

function postTypeProblems(type: PostTypeSpec, firstPull: number): string[] {
  const problems: string[] = [];
  const ids = type.steps.map((step) => step.id);
  if (new Set(ids).size !== ids.length) problems.push(`${type.id}: duplicate step ids`);
  if (type.delivery === 'api' && !type.steps.some((step) => step.effect === 'public'))
    problems.push(`${type.id}: no public step`);
  if (type.text.length === 0) problems.push(`${type.id}: no text limit`);
  if (type.media.minCount > type.media.maxCount) problems.push(`${type.id}: media min > max`);
  const windowHours = type.analytics?.windowHours;
  if (windowHours !== undefined && !(windowHours > firstPull))
    problems.push(`${type.id}: analytics window must cover the first pull at ${firstPull} h`);
  return problems;
}

function scheduleProblems(manifest: ProviderManifest): string[] {
  const { pullHours, followersEveryDays } = analyticsScheduleOf(manifest);
  const problems: string[] = [];
  const whole = pullHours.every(
    (hours, index) => Number.isInteger(hours) && hours > (pullHours[index - 1] ?? 0),
  );
  if (pullHours.length === 0 || pullHours.length > MAX_PULLS || !whole)
    problems.push(`analytics pull hours must be 1–${MAX_PULLS} whole hours, rising from above 0`);
  if (!(Number.isInteger(followersEveryDays) && followersEveryDays >= 1))
    problems.push('analytics follower cadence must be whole days, at least 1');
  return problems;
}

function settingsProblems(manifest: ProviderManifest): string[] {
  const defaults = manifest.settings.safeParse({});
  if (!defaults.success) return ['settings reject {}'];
  if (!isDeepStrictEqual(manifest.settings.safeParse(defaults.data).data, defaults.data))
    return ['settings do not round-trip'];
  return [];
}

function retentionProblems(manifest: ProviderManifest): string[] {
  const retention = manifest.dataRetention;
  if (retention === undefined) return [];
  const days = [retention.disconnectedDays, retention.lapsedDays];
  return days.every((value) => Number.isInteger(value) && value >= 1)
    ? []
    : ['data retention days must be whole and at least 1'];
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  try {
    Temporal.PlainDate.from(value, { overflow: 'reject' });
    return true;
  } catch {
    return false;
  }
}

function caveatProblems(manifest: ProviderManifest): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const { kind, checked } of manifest.setupCaveats ?? []) {
    if (!(SETUP_CAVEAT_KINDS as readonly string[]).includes(kind))
      problems.push(`setup caveat ${kind}: unknown kind`);
    if (!isIsoDate(checked))
      problems.push(`setup caveat ${kind}: checked ${checked} is not an ISO date`);
    if (seen.has(kind)) problems.push(`setup caveat ${kind}: listed twice`);
    seen.add(kind);
  }
  return problems;
}

function insightsProblems(manifest: ProviderManifest): string[] {
  const { insightsScope, scopes } = manifest.auth;
  if (insightsScope === undefined || scopes?.includes(insightsScope) === true) return [];
  return ['auth insights scope must be one of the auth scopes'];
}

// Comments are emptied two hours early and read every quarter of this time, so with less they would go between two reads.
const KEEP_HOURS_MIN = 4;

function audienceProblems(manifest: ProviderManifest, runtime: ProviderRuntime): string[] {
  const { audience } = manifest;
  if ((audience === undefined) !== (runtime.readAudience === undefined))
    return ['audience needs both the manifest entry and runtime.readAudience'];
  if (audience === undefined) return [];
  const problems: string[] = [];
  if (audience.scope !== undefined && manifest.auth.scopes?.includes(audience.scope) !== true)
    problems.push('audience scope must be one of the auth scopes');
  if ((audience.scope === undefined) !== (audience.capability === undefined))
    problems.push('audience scope and capability go together');
  const { keepHours = KEEP_HOURS_MIN } = audience;
  if (!Number.isInteger(keepHours) || keepHours < KEEP_HOURS_MIN)
    problems.push(`audience keep hours must be whole hours, at least ${KEEP_HOURS_MIN}`);
  return problems;
}

function scopeProblems(manifest: ProviderManifest): string[] {
  const scopes = manifest.auth.scopes;
  if (scopes === undefined)
    return manifest.auth.kind === 'oauth' ? ['auth scopes must be declared'] : [];
  const valid = scopes.length > 0 && !scopes.includes('') && new Set(scopes).size === scopes.length;
  return valid ? [] : ['auth scopes must be non-empty and unique'];
}

const CONNECT_PATHS = { redirect: true, chat: true } satisfies Record<ConnectPath, true>;
const REGISTRATION_KINDS = {
  client_secret: true,
  bot_token: true,
  on_demand: true,
  metadata_url: true,
} satisfies Record<RegistrationKind, true>;

function connectProblems(manifest: ProviderManifest, runtime: ProviderRuntime): string[] {
  const { auth } = manifest;
  if (!Object.hasOwn(CONNECT_PATHS, auth.connect)) return ['auth connect must be redirect or chat'];
  const chat = auth.connect === 'chat';
  const problems: string[] = [];
  if (chat !== isChatRuntime(runtime))
    problems.push(
      chat ? 'chat connect without a chat runtime' : 'redirect connect with a chat runtime',
    );
  const options = [auth.instanceScoped, auth.connectPicker, auth.loginHint];
  if (chat && options.some((option) => option !== undefined))
    problems.push('chat connect with instanceScoped, connectPicker or loginHint');
  return problems;
}

const WORKSPACE_APP_REGISTRATIONS: ReadonlySet<string> = new Set(['client_secret', 'bot_token']);

function registrationProblems(manifest: ProviderManifest): string[] {
  const kind: unknown = manifest.registration?.kind;
  if (typeof kind !== 'string' || !Object.hasOwn(REGISTRATION_KINDS, kind))
    return ['registration must be declared'];
  return manifest.workspaceApps === true && !WORKSPACE_APP_REGISTRATIONS.has(kind)
    ? ['workspaceApps needs a client_secret or bot_token registration']
    : [];
}

export function conformanceProblems(
  manifest: ProviderManifest,
  runtime: ProviderRuntime,
): string[] {
  const problems: string[] = [];
  if (manifest.id !== runtime.id) problems.push(`runtime id ${runtime.id} ≠ ${manifest.id}`);
  if (manifest.egressHosts.length === 0) problems.push('no egress hosts');
  if (manifest.postTypes.length === 0) problems.push('no post types');
  const firstPull = analyticsScheduleOf(manifest).pullHours[0] ?? 0;
  for (const type of manifest.postTypes) problems.push(...postTypeProblems(type, firstPull));
  if (manifest.auth.refresh !== 'none' && runtime.refresh === undefined)
    problems.push(`refresh ${manifest.auth.refresh} without runtime.refresh`);
  if (manifest.auth.instanceScoped === true && runtime.registerApp === undefined)
    problems.push('instanceScoped without runtime.registerApp');
  if (manifest.auth.connectPicker === 'kronaut' && manifest.auth.refresh !== 'none')
    problems.push('a Kronaut picker needs accounts without refreshable secrets');
  if (manifest.verify.mode !== 'none' && runtime.verify === undefined)
    problems.push(`verify ${manifest.verify.mode} without runtime.verify`);
  if (manifest.capabilities.analytics && runtime.analytics === undefined)
    problems.push('analytics without runtime.analytics');
  problems.push(...scheduleProblems(manifest));
  problems.push(...settingsProblems(manifest));
  problems.push(...retentionProblems(manifest));
  problems.push(...caveatProblems(manifest));
  problems.push(...scopeProblems(manifest));
  problems.push(...insightsProblems(manifest));
  problems.push(...audienceProblems(manifest, runtime));
  problems.push(...connectProblems(manifest, runtime));
  problems.push(...registrationProblems(manifest));
  return problems;
}
