import { expect, it } from 'vitest';
import * as core from './index.ts';
import { SETUP_CAVEAT_KINDS } from './setup-caveats.ts';

it('re-exports the public runtime names of every module', () => {
  expect(Object.keys(core).sort()).toEqual([
    'ACTIONS',
    'APPROVAL_REAUTH_MAX_AGE_MS',
    'COMBINING_RUNS',
    'DESTINATION_STATES',
    'DESTINATION_TRANSITIONS',
    'ENGAGEMENT_METRICS',
    'GRANTABLE_SCOPES',
    'ID_PREFIXES',
    'MAX_CONNECT_ACCOUNTS',
    'NEVER_GRANTABLE_ACTIONS',
    'POLICY_VERSION',
    'POST_METRICS',
    'PREVIEW_ARCHETYPES',
    'ProviderFailure',
    'READ_SCOPES',
    'RECENT_REAUTH_MAX_AGE_MS',
    'REPEAT_FREQS',
    'REPEAT_LIMITS',
    'ROLES',
    'RuleError',
    'SELF_ACTION',
    'SETUP_CAVEAT_KINDS',
    'STATE_REASONS',
    'SUMMED_METRICS',
    'TOO_MANY_ACCOUNTS',
    'WEEKDAYS',
    'analyticsScheduleOf',
    'authorize',
    'byKind',
    'canTransition',
    'checkRule',
    'decodePublicId',
    'dueTimeOf',
    'encodePublicId',
    'formatRule',
    'isAction',
    'isChatRuntime',
    'isCreditsDepleted',
    'isGrantableScope',
    'isProviderFailure',
    'isReasonFor',
    'lateLimitOf',
    'nextOccurrence',
    'occurrenceAt',
    'parseRule',
    'resolveLocal',
    'roleAllows',
    'scheduleAt',
    'stopsAnalytics',
    'toDate',
    'toDateOrNull',
  ]);
});

it('exports exactly the seven setup caveat kinds from @kronaut/core', () => {
  expect(SETUP_CAVEAT_KINDS).toEqual([
    'app_review',
    'business_verification',
    'paid_usage',
    'test_mode_token_expiry',
    'legal_entity',
    'login_availability',
    'trial_access',
  ]);
  expect(core).toHaveProperty('SETUP_CAVEAT_KINDS', SETUP_CAVEAT_KINDS);
});
