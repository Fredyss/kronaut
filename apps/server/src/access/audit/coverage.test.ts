import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderOpenApi } from '../../openapi.ts';

const SERVER = new URL('../../', import.meta.url);

const RECORDED: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'access/audit/coverage.db.test.ts': {
    'agent_auth.revoke': 'grant.revoked',
    'agent_auth.token': 'grant.created',
    'auth.login': 'auth.login_succeeded',
    'comments.create': 'comment.created',
    'media.update': 'media.updated',
    'saved_texts.delete': 'saved_text.deleted',
    'saved_texts.update': 'saved_text.updated',
    'standing_approvals.grant': 'standing_approval.granted',
    'standing_approvals.revoke': 'standing_approval.revoked',
    'webhooks.rotate_secret': 'webhook_endpoint.secret_rotated',
    'webhooks.test': 'webhook_endpoint.tested',
  },
  'access/channels/brand.db.test.ts': {
    'channels.set_brand': 'channel.brand_updated',
  },
  'access/channels/chat/connect-chat.db.test.ts': {
    'channels.connect_chat': 'channel.connected',
  },
  'access/channels/connect.db.test.ts': {
    'channels.connect_callback': 'channel.reconnected',
    'channels.connect_server_callback': 'channel.reconnected',
  },
  'access/channels/disconnect.db.test.ts': {
    'channels.disconnect': 'channel.disconnected',
  },
  'access/channels/selection/selection.db.test.ts': {
    'channels.selection_confirm': 'channel.connected',
  },
  'access/channels/workspace-apps/bot-token.db.test.ts': {
    'provider_apps.save_bot_token': 'provider_app.bot_token_replaced',
  },
  'access/channels/workspace-apps/workspace-apps.db.test.ts': {
    'provider_apps.disable': 'provider_app.disabled',
    'provider_apps.register': 'provider_app.registered',
    'provider_apps.replace_secret': 'provider_app.secret_replaced',
  },
  'actors/cli/cli.db.test.ts': {
    'auth.password_reset': 'user.password_reset',
  },
  'actors/destinations/actions.db.test.ts': {
    'destinations.cancel': 'destination.canceled',
    'destinations.mark_published': 'destination.marked_published',
    'destinations.send_again': 'destination.resent',
  },
  'actors/destinations/return-to-draft.db.test.ts': {
    'destinations.return_to_draft': 'destination.returned_to_draft',
  },
  'actors/evergreen/evergreen.db.test.ts': {
    'evergreen.mark': 'evergreen.marked',
    'evergreen.unmark': 'evergreen.unmarked',
  },
  'actors/media/brand-image/brand-image.db.test.ts': {
    'brand_images.make': 'media.brand_image_made',
  },
  'actors/media/clearing/routes.db.test.ts': {
    'media_clearing.confirm': 'media_clearing.confirmed',
    'media_clearing.update': 'media_clearing.updated',
  },
  'actors/media/import/import.db.test.ts': {
    'media.import_create': 'media.restored',
  },
  'actors/media/library/keep.db.test.ts': {
    'media.keep': 'media.kept',
    'media.unkeep': 'media.unkept',
  },
  'actors/media/library/library.db.test.ts': {
    'media.clear_ai': 'media.ai_cleared',
    'media.delete': 'media.deleted',
  },
  'actors/media/media-audit.db.test.ts': {
    'media.upload': 'media.restored',
  },
  'actors/media/media.db.test.ts': {
    'media.mark_ai': 'media.ai_marked',
  },
  'actors/media/video/process.db.test.ts': {
    'media.video_complete': 'media.restored',
    'media.video_upload': 'media.ai_marked',
  },
  'actors/meta/meta.db.test.ts': {
    'meta.deauthorize': 'channel.deauthorized',
    'meta.deletion': 'channel.data_deleted',
  },
  'actors/post-import/post-import.db.test.ts': {
    'posts.import': 'destination.scheduled',
  },
  'actors/review-links/erase.db.test.ts': {
    'review_links.erase_reviewer': 'reviewer.erased',
  },
  'actors/review-links/review-links.db.test.ts': {
    'review_links.create': 'review_link.created',
    'review_links.revoke': 'review_link.revoked',
  },
  'actors/review-links/reviewer/reviewer-comments.db.test.ts': {
    'review.comment': 'comment.created',
  },
  'actors/review-links/reviewer/reviewer-decide.db.test.ts': {
    'review.decide': 'review_link.decided',
  },
  'actors/review-links/reviewer/reviewer-session.db.test.ts': {
    'review.code': 'review_link.code_issued',
    'review.open': 'review_link.opened',
    'review.verify': 'review_link.verified',
  },
  'actors/rss-feeds/routes.db.test.ts': {
    'rss_feeds.create': 'rss_feed.created',
    'rss_feeds.delete': 'rss_feed.deleted',
    'rss_feeds.update': 'rss_feed.updated',
  },
  'actors/series/series.db.test.ts': {
    'series.resume': 'series.resumed',
    'series.stop': 'series.stopped',
  },
  'actors/workspace-deletion/routes.db.test.ts': {
    'workspaces.delete': 'workspace.deletion_requested',
    'workspaces.undo_deletion': 'workspace.deletion_undone',
  },
  'actors/workspace-export/routes.db.test.ts': {
    'workspace_exports.create': 'workspace.export_requested',
    'workspace_exports.delete': 'workspace.export_deleted',
  },
  'flow/posts/draft/delete.db.test.ts': {
    'posts.delete': 'post.deleted',
    'posts.duplicate': 'post.duplicated',
  },
  'flow/posts/schedule/cancel.db.test.ts': {
    'posts.cancel': 'destination.canceled',
  },
  'flow/posts/schedule/post-audit.db.test.ts': {
    'approvals.decide': 'post.approval_decided',
    'approvals.withdraw': 'post.approval_withdrawn',
    'posts.request_approval': 'post.approval_requested',
    'posts.reschedule': 'destination.rescheduled',
    'posts.schedule': 'destination.scheduled',
    'posts.unschedule': 'destination.unscheduled',
    'posts.update': 'post.updated',
  },
  'flow/posts/schedule/signature.db.test.ts': {
    'channels.set_signature': 'channel.signature_updated',
  },
  'actors/standing-approvals/restored.db.test.ts': {
    'agent_auth.connected_confirm': 'grant.confirmed',
    'grants.confirm': 'grant.confirmed',
    'standing_approvals.confirm': 'standing_approval.confirmed',
  },
  'identity/auth/grants/grants.db.test.ts': {
    'grants.create': 'grant.created',
    'grants.revoke': 'grant.revoked',
  },
  'identity/auth/oauth/connected/connected.db.test.ts': {
    'agent_auth.connected_revoke': 'grant.revoked',
  },
  'identity/auth/passkeys/adding.db.test.ts': {
    'auth.passkey_add': 'user.second_factor_added',
  },
  'identity/auth/passkeys/managing.db.test.ts': {
    'auth.passkey_remove': 'user.second_factor_removed',
  },
  'identity/auth/passkeys/sign-in.db.test.ts': {
    'auth.login_passkey': 'auth.login_succeeded',
  },
  'identity/auth/password-change.db.test.ts': {
    'auth.password_change': 'user.password_changed',
  },
  'identity/auth/reauth.db.test.ts': {
    'auth.reauthenticate': 'auth.reauthenticated',
  },
  'identity/auth/sign-up/sign-up.db.test.ts': {
    'auth.sign_up': 'user.signed_up',
  },
  'identity/auth/second-factor/setup-link.db.test.ts': {
    'auth.setup_link': 'user.setup_link_mailed',
    'auth.setup_link_open': 'user.setup_link_opened',
  },
  'identity/auth/access-review/access-review.db.test.ts': {
    'auth.access_review_confirm': 'user.access_reviewed',
  },
  'identity/auth/second-factor/setup.db.test.ts': {
    'auth.recovery_codes': 'user.recovery_codes_renewed',
    'auth.totp_confirm': 'user.second_factor_added',
    'auth.totp_remove': 'user.second_factor_removed',
  },
  'identity/auth/second-factor/sign-in-code.db.test.ts': {
    'auth.login_code': 'auth.login_succeeded',
  },
  'identity/webhooks/endpoints/endpoints.db.test.ts': {
    'webhooks.change_url': 'webhook_endpoint.url_changed',
    'webhooks.create': 'webhook_endpoint.created',
    'webhooks.delete': 'webhook_endpoint.deleted',
    'webhooks.update': 'webhook_endpoint.updated',
  },
  'identity/webhooks/restored.db.test.ts': {
    'webhooks.confirm': 'webhook_endpoint.confirmed',
  },
  'policy/approval-policy/policy-routes.db.test.ts': {
    'approvals.brand_policy_delete': 'approvals.brand_policy_delete',
    'approvals.brand_policy_update': 'approvals.brand_policy_update',
    'approvals.policy_update': 'approvals.policy_update',
  },
  'records/short-links/routes.db.test.ts': {
    'channels.set_shorten_links': 'channel.shorten_links_updated',
    'link_shortener.connect': 'link_shortener.connected',
    'link_shortener.remove': 'link_shortener.removed',
    'link_shortener.update': 'link_shortener.updated',
  },
  'steps/brands/brands.db.test.ts': {
    'brands.create': 'brand.created',
    'brands.update': 'brand.updated',
  },
  'steps/brands/style/style.db.test.ts': {
    'brands.logo_add': 'brand.logo_added',
    'brands.style_save': 'brand.style_updated',
  },
  'steps/groups/groups.db.test.ts': {
    'groups.add_channel': 'account_group.channel_added',
    'groups.create': 'account_group.created',
    'groups.delete': 'account_group.deleted',
    'groups.remove_channel': 'account_group.channel_removed',
    'groups.update': 'account_group.renamed',
  },
  'steps/groups/presets.db.test.ts': {
    'groups.update_channel_settings': 'account_group.channel_settings_updated',
    'groups.set_saved_text': 'account_group.saved_text_updated',
  },
  'steps/queue/queue.db.test.ts': {
    'channels.queue_update': 'channel.queue_updated',
  },
  'steps/saved-texts/saved-texts.db.test.ts': {
    'saved_texts.create': 'saved_text.created',
  },
  'steps/tags/tags.db.test.ts': {
    'posts.tags_replace': 'post.tags_changed',
    'tags.create': 'tag.created',
    'tags.delete': 'tag.deleted',
    'tags.update': 'tag.updated',
  },
};

const NOT_RECORDED: Readonly<Record<string, string>> = {
  'agent_auth.consent': 'issues a short-lived code; agent_auth.token records the grant',
  'agent_auth.register': 'registers a client that can do nothing until a person connects it',
  'auth.login_passkey_options': 'stores nothing; auth.login_passkey records the sign-in',
  'auth.passkey_options': 'stores nothing; auth.passkey_add records the new passkey',
  'auth.passkey_rename': "changes only the name of the caller's own passkey",
  'auth.passkey_proof_options': 'stores nothing; the route that takes the proof records it',
  'auth.logout': "ends only the caller's own session",
  'auth.me_update': "changes only the caller's own name or language",
  'auth.totp_start': 'stores nothing; auth.totp_confirm records the new app',
  'brand_images.preview': 'draws a picture and stores nothing',
  'channels.connect_start': 'connects nothing; at most it registers the app of a new server',
  'channels.selection_cancel': 'drops a pending choice before any channel exists',
  'mcp.endpoint': 'runs other routes, which record their own writes',
  'media.video_part': 'is one part of a file that is not in the library yet',
  'notifications.mark_read': "changes only the caller's own inbox",
  'notifications.preferences_update': "changes only the caller's own mails",
  'posts.create': 'writes a draft, whose row keeps who made it',
  'posts.import_check': 'checks a file and saves no post',
};

const WRITING_GETS = ['channels.connect_callback', 'channels.connect_server_callback'];

function writingRoutes(): string[] {
  const { paths } = JSON.parse(renderOpenApi()) as {
    paths: Record<string, Record<string, { operationId: string }>>;
  };
  return Object.values(paths)
    .flatMap((path) => Object.entries(path))
    .filter(([method, { operationId }]) => method !== 'get' || WRITING_GETS.includes(operationId))
    .map(([, { operationId }]) => operationId);
}

describe('audit_coverage of every writing route (AUD-01)', () => {
  it('says for each route what it records, or why it records nothing', () => {
    const listed = [
      ...Object.values(RECORDED).flatMap((routes) => Object.keys(routes)),
      ...Object.keys(NOT_RECORDED),
    ];
    expect(listed.toSorted()).toEqual(writingRoutes().toSorted());
  });

  it.each(Object.entries(RECORDED))('finds each recorded action in %s', (file, routes) => {
    const path = new URL(file, SERVER);
    expect(existsSync(path)).toBe(true);
    const source = readFileSync(path, 'utf8');
    const unchecked = Object.values(routes).filter((action) => !source.includes(`'${action}'`));
    expect(unchecked).toEqual([]);
  });
});
