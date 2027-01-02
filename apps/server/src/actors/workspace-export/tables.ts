type Reason =
  | 'secret'
  | 'internal state'
  | 'work in progress'
  | 'made again from the master'
  | 'a copy of other tables'
  | 'belongs to one member'
  | 'technical trace of a person'
  | 'says nothing about the work'
  | 'belongs to the server';

type Filter = 'workspace' | 'self' | 'organization' | 'members';

export interface ExportedTable {
  readonly table: string;
  readonly file: string;
  readonly filter: Filter;
  readonly columns: readonly string[];
  readonly left: Readonly<Record<string, Reason>>;
}

interface Choice {
  readonly left?: { readonly [R in Reason]?: string };
  readonly file?: string;
  readonly filter?: Filter;
}

function names(list: string): string[] {
  return list.split(/\s+/).filter((name) => name !== '');
}

function exported(table: string, columns: string, choice: Choice = {}): ExportedTable {
  const left = Object.entries(choice.left ?? {}).flatMap(([reason, list]) =>
    names(list).map((column) => [column, reason as Reason] as const),
  );
  return {
    table,
    file: choice.file ?? table,
    filter: choice.filter ?? 'workspace',
    columns: names(columns),
    left: Object.fromEntries(left),
  };
}

const ORGANIZATION: readonly ExportedTable[] = [
  exported(
    'workspaces',
    `id organization_id name slug timezone default_language created_at updated_at
     deletion_requested_at`,
    { filter: 'self', left: { 'internal state': 'deletion_audit_rows' } },
  ),
  exported('organizations', 'id name', {
    filter: 'organization',
    left: {
      'belongs to the server':
        'plan billing_customer_ref created_at updated_at deletion_requested_at',
    },
  }),
  exported(
    'memberships',
    'workspace_id user_id role can_approve resource_scope created_at updated_at',
    { filter: 'members', file: 'members', left: { 'belongs to one member': 'email_muted' } },
  ),
  exported(
    'access_scopes',
    'workspace_id id user_id grant_id brand_id location_id social_account_id created_at',
  ),
  exported(
    'access_grants',
    `workspace_id id kind name sponsor_user_id oauth_client_id oauth_redirect_origin
     oauth_client_host scopes resource_scope rate_limit_per_min expires_at revoked_at revoked_by last_used_at created_at updated_at paused_at`,
  ),
  exported(
    'standing_approvals',
    `workspace_id id grant_id social_account_id granted_by_user_id window_start window_end
     daily_cap created_at revoked_at revoked_by_user_id paused_at`,
  ),
  exported(
    'brands',
    `workspace_id id name slug default_language timezone website_url approved_domains archived_at
     created_at updated_at`,
  ),
  exported('brand_logos', 'workspace_id id brand_id sha256 bytes width height created_at', {
    left: { 'internal state': 'storage_key' },
  }),
  exported(
    'brand_styles',
    `workspace_id brand_id version logo_on_light_id logo_on_dark_id colour_main colour_accent
     colour_light colour_dark heading_font text_font layouts tone created_at updated_at`,
  ),
  exported(
    'brand_images',
    `workspace_id media_asset_id brand_id style_version layout layout_version format background
     texts photo_id agent_words words_grant_id created_by_user_id created_by_grant_id created_at`,
  ),
  exported(
    'locations',
    `workspace_id id brand_id name timezone default_language address landing_url
     local_instructions archived_at created_at updated_at`,
  ),
  exported(
    'campaigns',
    `workspace_id id brand_id name brief starts_on ends_on color archived_at created_at
     updated_at`,
  ),
  exported('tags', 'workspace_id id name color created_at updated_at'),
  exported('saved_texts', 'workspace_id id name doc doc_schema_v created_at updated_at'),
];

const CHANNELS: readonly ExportedTable[] = [
  exported(
    'provider_apps',
    `id provider instance_host client_id status review_state last_verified_at created_at
     updated_at redirect_uri workspace_id bot_username`,
    {
      left: {
        secret: `client_secret_ciphertext client_secret_nonce client_secret_wrapped_dek
          kek_version bot_token_ciphertext bot_token_nonce bot_token_wrapped_dek
          bot_token_kek_version`,
        'internal state': 'has_client_secret has_bot_token',
      },
    },
  ),
  exported(
    'social_accounts',
    `workspace_id id provider provider_app_id provider_account_id account_kind handle
     display_name profile_url brand_id location_id status status_reason status_changed_at
     access_expires_at refresh_expires_at last_ok_at last_error_at last_error_code capabilities
     created_at updated_at provider_subject_id saved_text_id shorten_links`,
  ),
  exported(
    'account_groups',
    'workspace_id id name description saved_text_id created_by archived_at created_at updated_at',
  ),
  exported(
    'account_group_members',
    'workspace_id group_id social_account_id settings added_by added_at',
  ),
  exported('queue_slots', 'workspace_id social_account_id weekday local_time timezone created_at'),
  exported(
    'rss_feeds',
    `workspace_id id url name mode template owner_user_id state paused_reason etag last_modified
     last_checked_at last_error failing_since created_at updated_at restore_held`,
  ),
  exported('rss_feed_channels', 'workspace_id feed_id social_account_id'),
  exported(
    'rss_items',
    `workspace_id feed_id key outcome error_code attempts post_id created_at last_seen_at
     media_import_id text alt_text`,
  ),
  exported('link_shorteners', 'workspace_id id provider base_url domain created_at updated_at', {
    left: { secret: 'key_ciphertext key_nonce key_wrapped_dek kek_version aad_v' },
  }),
  exported(
    'webhook_endpoints',
    `workspace_id id url description events previous_secret_expires_at enabled disabled_reason
     consecutive_failures failing_since created_by_user_id created_at updated_at paused_at`,
    {
      left: {
        secret: `secret_ciphertext secret_nonce secret_wrapped_dek kek_version
          previous_secret_ciphertext previous_secret_nonce previous_secret_wrapped_dek`,
      },
    },
  ),
];

const POSTS: readonly ExportedTable[] = [
  exported(
    'posts',
    `workspace_id id brand_id location_id campaign_id title origin created_by_user_id
     created_by_grant_id schedule_mode schedule_local schedule_tz version agent_dirty
     publish_summary settle_seq deleted_at created_at updated_at series_id other_key_edited`,
  ),
  exported('post_tags', 'workspace_id post_id tag_id'),
  exported(
    'post_variants',
    `workspace_id id post_id is_default label content_language forked_from_post_version
     created_at updated_at`,
  ),
  exported(
    'variant_items',
    'workspace_id id post_id variant_id position role delay_minutes doc doc_schema_v created_at updated_at',
  ),
  exported(
    'item_media',
    `workspace_id id item_id media_asset_id position alt_text transform cover_asset_id created_at updated_at`,
  ),
  exported(
    'post_revisions',
    `workspace_id post_id post_version snapshot snapshot_v content_hash content_hash_v reason
     created_by_user_id created_by_grant_id agent_tainted created_at`,
  ),
  exported(
    'revision_destinations',
    `workspace_id post_id post_version social_account_id publish_type variant_id content_hash
     agent_authored unsigned_hash`,
  ),
  exported(
    'post_series',
    `workspace_id id rrule dtstart_local timezone owner_user_id owner_grant_id state
     state_reason occurrences created_at updated_at`,
  ),
  exported(
    'evergreen_posts',
    `workspace_id post_id owner_user_id owner_grant_id state state_reason created_at updated_at`,
  ),
  exported(
    'evergreen_runs',
    'workspace_id id evergreen_post_id social_account_id copy_post_id slot_at created_at',
  ),
  exported(
    'media_assets',
    `workspace_id id kind state source_sha256 sha256 mime bytes width height duration_ms
     original_name alt_text ai_generated in_library uploaded_by_user_id uploaded_by_grant_id
     original_purged_at deleted_at created_at updated_at rejected_reason duplicate_of_id
     frame_rate_milli ai_locked`,
    { left: { 'internal state': 'storage_key upload_expires_at' } },
  ),
  exported('media_stills', 'workspace_id image_id video_id at_ms created_at'),
  exported(
    'comments',
    `workspace_id id post_id parent_id anchor variant_id item_id item_media_id destination_id
     post_version quote body author_user_id author_grant_id review_link_id author_name
     author_email resolved_at resolved_by edited_at deleted_at created_at updated_at
     reviewer_verified_at`,
  ),
];

const APPROVALS: readonly ExportedTable[] = [
  exported(
    'approval_policies',
    `workspace_id id brand_id mode stages required_approvals reschedule_tolerance_min
     allow_self_approval allow_reviewer_links version created_at updated_at`,
  ),
  exported(
    'approval_requests',
    `workspace_id id post_id post_version content_hash content_hash_v policy_id policy_version
     policy_snapshot required_approvals state void_reason requested_by_user_id
     requested_by_grant_id note resolved_at created_at updated_at`,
  ),
  exported(
    'approval_request_destinations',
    `workspace_id request_id destination_id content_hash schedule_bound shown_local shown_tz
     tolerance_min frozen_signature`,
  ),
  exported(
    'approval_decisions',
    `workspace_id id request_id decision approver_kind user_id review_link_id reviewer_email
     otp_verified_at session_reauth_at comment_id created_at reviewer_email_normalized`,
  ),
  exported(
    'review_links',
    `workspace_id id invitee_email invitee_name can_comment can_decide expires_at revoked_at
     revoked_by created_by otp_failures otp_locked_until last_used_at use_count created_at
     updated_at invitee_email_normalized language`,
    { left: { secret: 'token_hash' } },
  ),
  exported('review_link_posts', 'workspace_id review_link_id post_id'),
  exported(
    'destination_consents',
    `workspace_id id destination_id content_hash content_hash_v settings via request_id user_id
     created_at`,
  ),
];

const PUBLISHING: readonly ExportedTable[] = [
  exported(
    'post_destinations',
    `workspace_id id post_id variant_id social_account_id provider publish_type delivery_mode
     settings settings_v selection_source source_group_id state state_reason version
     scheduled_local scheduled_tz scheduled_at tz_resolution tzdb_version run_at deadline_at
     scheduled_by_user_id scheduled_by_grant_id frozen_at frozen_post_version content_hash
     content_hash_v agent_content account_label brand_id_at_freeze location_id_at_freeze
     approval_required approval_request_id approval_schedule_bound approved_scheduled_local
     approved_scheduled_tz approved_tolerance_min preflight preflight_acked_codes attempt_count
     cancel_requested_at remote_id remote_url published_at resolution verified_at
     last_error_code last_error_message created_at updated_at skip_signature frozen_signature
     standing_approval_id agent_mark_exempt restore_held`,
    {
      left: {
        'internal state':
          'lease_until claimed_attempt_id provider_state provider_state_v resend_send_id',
      },
    },
  ),
  exported(
    'destination_items',
    `workspace_id destination_id position role state rendered_text rendered_sha256
     send_started_at confirmed_at remote_id remote_url reply_to_remote_id anchor delay_minutes`,
    { left: { 'internal state': 'provider_state' } },
  ),
  exported(
    'destination_sends',
    `workspace_id destination_id position role social_account_id provider publish_type settings media
     content_hash frozen_at rendered_text rendered_sha256 state basis refusal resent opened_at
     settled_at remote_id remote_url anchor created_at updated_at`,
    { left: { 'internal state': 'provider_state run_id send_id attempt_id' } },
  ),
  exported(
    'destination_covers',
    `workspace_id destination_id sent_at state reason waits_for doubt tries settled_at created_at
     updated_at`,
    { left: { 'internal state': 'send_id next_at try_id try_at ends_as told_at' } },
  ),
  exported('destination_media', 'workspace_id destination_id media_asset_id'),
  exported(
    'publish_attempts',
    `workspace_id id destination_id attempt_no kind post_version started_at public_send_at
     finished_at outcome counted item_position http_status provider_request_id error_code
     error_message retry_after remote_id remote_url created_at anchor`,
    { left: { 'internal state': 'worker_id' } },
  ),
  exported(
    'short_links',
    `workspace_id destination_id url_sha256 long_url target short_url link_id state error_code
     attempts clicks clicks_read_at created_at updated_at`,
    { left: { 'internal state': 'clicks_due_at' } },
  ),
  exported(
    'account_daily_metrics',
    'workspace_id social_account_id day metric value observed_at provider api_version',
  ),
  exported(
    'post_metric_snapshots',
    'workspace_id destination_id metric value observed_at provider api_version',
  ),
  exported(
    'audit_events',
    `workspace_id id occurred_at actor_kind actor_id grant_kind sponsor_user_id
     on_behalf_of_user_id surface action tool resource_kind resource_id post_id post_version
     brand_id location_id account_group_id social_account_ids approval_request_id decision
     policy_version policy_reason outcome error_code args_summary correlation_id request_id`,
    { left: { 'technical trace of a person': 'ip_prefix ua_hash idempotency_key' } },
  ),
];

export const EXPORTED_TABLES: readonly ExportedTable[] = [
  ...ORGANIZATION,
  ...CHANNELS,
  ...POSTS,
  ...APPROVALS,
  ...PUBLISHING,
];
