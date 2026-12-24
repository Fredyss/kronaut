import type { DB } from '@kronaut/db';
import { sql, type UpdateObject } from 'kysely';
import { APPROVAL_UNBOUND } from '../../policy/approval-policy/scheduling-permission/bindings.ts';

// A new schedule is a new publish. Checkpoints, the attempt budget and a cancel request belong to the previous one.
export const FRESH_PUBLISH: UpdateObject<DB, 'post_destinations'> = {
  attempt_count: 0,
  claimed_attempt_id: null,
  provider_state: sql`'{}'::jsonb`,
  last_error_code: null,
  last_error_message: null,
  cancel_requested_at: null,
};

export const UNFROZEN: UpdateObject<DB, 'post_destinations'> = {
  ...FRESH_PUBLISH,
  ...APPROVAL_UNBOUND,
  frozen_at: null,
  frozen_post_version: null,
  content_hash: null,
  content_hash_v: null,
  frozen_signature: null,
  brand_id_at_freeze: null,
  location_id_at_freeze: null,
  scheduled_local: null,
  scheduled_tz: null,
  scheduled_at: null,
  tz_resolution: null,
  tzdb_version: null,
  run_at: null,
  deadline_at: null,
  preflight: null,
  preflight_acked_codes: [],
};
