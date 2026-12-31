import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { Mailer } from '@kronaut/egress/smtp';
import type { MediaStore } from '@kronaut/media';
import type { OnBrandMoved } from './access/channels/brand.ts';
import { channelRoutes } from './access/channels/routes.ts';
import { destinationRoutes } from './actors/destinations/routes.ts';
import { evergreenRoutes } from './actors/evergreen/routes.ts';
import { mcpRoutes } from './actors/mcp/routes.ts';
import type { MediaSigner } from './actors/media/access.ts';
import { brandImageRoutes } from './actors/media/brand-image/routes.ts';
import { importRoutes } from './actors/media/import/import-routes.ts';
import { libraryRoutes } from './actors/media/library/library-routes.ts';
import { assetPreviews } from './actors/media/preview.ts';
import { mediaRoutes } from './actors/media/routes.ts';
import type { Staging } from './actors/media/staging.ts';
import { createStills } from './actors/media/stills/stills.ts';
import { MEDIA_BODY_LIMITS, uploadRoutes } from './actors/media/video/upload-routes.ts';
import { META_BODY_LIMITS, metaRoutes } from './actors/meta/routes.ts';
import { onboardingRoutes } from './actors/onboarding/routes.ts';
import { postImportRoutes } from './actors/post-import/routes.ts';
import { reviewerErasureRoutes } from './actors/review-links/erase-routes.ts';
import { reviewerRoutes } from './actors/review-links/reviewer/routes.ts';
import { reviewLinkRoutes } from './actors/review-links/routes.ts';
import { rssFeedRoutes } from './actors/rss-feeds/routes.ts';
import { seriesRoutes } from './actors/series/routes.ts';
import { standingApprovalRoutes } from './actors/standing-approvals/routes.ts';
import { systemProviderAppRoutes } from './actors/system/provider-app-routes.ts';
import { systemStatusRoutes } from './actors/system/routes.ts';
import { workspaceDeletionRoutes } from './actors/workspace-deletion/routes.ts';
import type { ExportFiles } from './actors/workspace-export/files.ts';
import { workspaceExportRoutes } from './actors/workspace-export/routes.ts';
import type { BrokerClient } from './base/broker/client.ts';
import type { HttpDeps } from './base/http/pipeline/kernel.ts';
import type { BoundRoute, RequestContext } from './base/http/request.ts';
import { systemRoutes } from './base/http/system-routes.ts';
import type { ProviderRegistry } from './base/providers/providers.ts';
import { postRoutes } from './flow/posts/routes.ts';
import { endCover, requestEnder } from './flow/posts/schedule/standing-end.ts';
import { accessReviewRoutes } from './identity/auth/access-review/review-routes.ts';
import { authenticate } from './identity/auth/authenticate.ts';
import { grantRoutes } from './identity/auth/grants/grant-routes.ts';
import { agentAuthRoutes } from './identity/auth/oauth/agent-auth-routes.ts';
import { connectedAgentRoutes } from './identity/auth/oauth/connected/connected-routes.ts';
import { consentRoutes } from './identity/auth/oauth/consent/consent-routes.ts';
import { passkeyAddRoutes } from './identity/auth/passkeys/add-routes.ts';
import { passkeyManageRoutes } from './identity/auth/passkeys/manage-routes.ts';
import { passkeyProofRoutes } from './identity/auth/passkeys/prove-passkey.ts';
import { passkeySignInRoutes } from './identity/auth/passkeys/sign-in-routes.ts';
import { passwordChangeRoutes } from './identity/auth/password-change.ts';
import { profileRoutes } from './identity/auth/profile-routes.ts';
import { reauthRoutes } from './identity/auth/reauth.ts';
import { type AuthDeps, authRoutes } from './identity/auth/routes.ts';
import { secondFactorChangeRoutes } from './identity/auth/second-factor/change-routes.ts';
import { setupLinkRoutes } from './identity/auth/second-factor/setup-link-routes.ts';
import { setupRoutes } from './identity/auth/second-factor/setup-routes.ts';
import { guardSession } from './identity/auth/session-guard.ts';
import { signInRoutes } from './identity/auth/sign-in.ts';
import { signUpRoutes } from './identity/auth/sign-up/routes.ts';
import { webhookRoutes } from './identity/webhooks/endpoints/endpoint-routes.ts';
import type { DeletionLog } from './infrastructure/deletion-log/log.ts';
import type { CronTask } from './infrastructure/jobs/cron-tasks.ts';
import { policyRoutes } from './policy/approval-policy/policy-routes.ts';
import { analyticsRoutes } from './records/analytics/routes.ts';
import { commentRoutes } from './records/comments/routes.ts';
import { notificationRoutes } from './records/notifications/routes.ts';
import { shortLinkRoutes } from './records/short-links/routes.ts';
import { approvalRoutes } from './steps/approvals/routes.ts';
import { brandRoutes } from './steps/brands/routes.ts';
import { BRAND_BODY_LIMITS, styleRoutes } from './steps/brands/style/routes.ts';
import { groupRoutes } from './steps/groups/routes.ts';
import { endLostCovers } from './steps/publish/video-cover/rights.ts';
import { queueRoutes } from './steps/queue/routes.ts';
import { savedTextRoutes } from './steps/saved-texts/routes.ts';
import { tagRoutes } from './steps/tags/routes.ts';

export const API_BODY_LIMITS: Readonly<Record<string, number>> = {
  ...MEDIA_BODY_LIMITS,
  ...META_BODY_LIMITS,
  ...BRAND_BODY_LIMITS,
};

export const API_SIGN_IN: Pick<HttpDeps, 'authenticate' | 'guardSession'> = {
  authenticate,
  guardSession,
};

export interface ApiRouteDeps {
  readonly http: HttpDeps;
  readonly store: MediaStore;
  readonly signer: MediaSigner;
  readonly staging: Staging;
  readonly exportFiles: ExportFiles;
  readonly deletionLog: DeletionLog;
  readonly keyring: Keyring;
  readonly providers: ProviderRegistry;
  readonly cronTasks: readonly CronTask[];
  readonly feedHttp?: HttpClient | undefined;
  readonly metadataHttp?: HttpClient | undefined;
  readonly mailer?: Mailer | null | undefined;
  readonly broker: BrokerClient;
}

interface ReviewRouteDeps {
  readonly http: HttpDeps;
  readonly providers: ProviderRegistry;
  readonly signer: MediaSigner;
  readonly mailer: Mailer | null;
  readonly deletionLog: DeletionLog;
}

function reviewRoutes({ http, providers, signer, mailer, deletionLog }: ReviewRouteDeps) {
  const deps = { reviewKey: http.keys.review, mailer, publicBaseUrl: http.publicBaseUrl };
  return [
    ...reviewLinkRoutes(deps),
    ...reviewerErasureRoutes(deletionLog),
    ...reviewerRoutes({ ...deps, db: http.db, providers, previews: assetPreviews(signer) }),
  ];
}

function instanceRoutes({
  http,
  providers,
  cronTasks,
  broker,
}: Pick<ApiRouteDeps, 'http' | 'providers' | 'cronTasks' | 'broker'>) {
  const instanceAdmins = http.instanceAdmins ?? [];
  return [
    ...systemStatusRoutes({ providers, cronTasks, instanceAdmins, broker }),
    ...systemProviderAppRoutes({ providers, instanceAdmins, publicBaseUrl: http.publicBaseUrl }),
  ];
}

function accountRoutes(deps: AuthDeps) {
  return [
    ...authRoutes(deps),
    ...signInRoutes(deps),
    ...signUpRoutes(deps),
    ...passkeySignInRoutes(deps),
    ...passkeyProofRoutes(deps),
    ...passkeyAddRoutes(deps),
    ...passkeyManageRoutes(deps),
    ...reauthRoutes(deps),
    ...profileRoutes(deps),
    ...passwordChangeRoutes(deps),
    ...setupLinkRoutes(deps),
    ...setupRoutes(deps),
    ...secondFactorChangeRoutes(deps),
    ...accessReviewRoutes(deps),
  ];
}

function allBrandRoutes(store: MediaStore, signer: MediaSigner, onMoved: OnBrandMoved) {
  return [
    ...brandRoutes(onMoved),
    ...styleRoutes({ store, signer }),
    ...brandImageRoutes({ store }),
  ];
}

async function onRevoked(
  trx: TenantDb,
  ctx: RequestContext,
  workspaceId: string,
  grantId: string,
): Promise<void> {
  const by = await requestEnder(trx, workspaceId, ctx);
  await endCover(trx, by, workspaceId, { kind: 'grant', grantId });
}

export function apiRoutes({
  http,
  store,
  signer,
  staging,
  exportFiles,
  deletionLog,
  keyring,
  providers,
  cronTasks,
  feedHttp,
  metadataHttp,
  mailer = null,
  broker,
}: ApiRouteDeps): BoundRoute[] {
  const origin = new URL(http.publicBaseUrl).origin;
  const onBrandMoved: OnBrandMoved = (trx, workspaceId, accountIds) =>
    endLostCovers(trx, workspaceId, http.clock(), accountIds);
  const routes = [
    ...systemRoutes(http),
    ...accountRoutes({ ...http, keyring, mailer }),
    ...mediaRoutes({ store, signer, clock: http.clock }),
    ...libraryRoutes({ signer }),
    ...uploadRoutes({ staging }),
    ...importRoutes(),
    ...postRoutes({
      providers,
      previews: assetPreviews(signer),
      stills: createStills({ db: http.db, store }),
    }),
    ...postImportRoutes({ providers }),
    ...destinationRoutes({ providers }),
    ...approvalRoutes({ providers }),
    ...policyRoutes({
      onChanged: (trx, workspaceId) => endLostCovers(trx, workspaceId, http.clock()),
    }),
    ...queueRoutes(),
    ...seriesRoutes(),
    ...evergreenRoutes(),
    ...tagRoutes(),
    ...allBrandRoutes(store, signer, onBrandMoved),
    ...groupRoutes({ providers }),
    ...savedTextRoutes(),
    ...rssFeedRoutes({ providers, http: feedHttp }),
    ...analyticsRoutes(providers),
    ...shortLinkRoutes({ broker }),
    ...commentRoutes(),
    ...notificationRoutes(),
    ...grantRoutes({ grantKey: http.keys.grant, onRevoked }),
    ...agentAuthRoutes({ db: http.db, grantKey: http.keys.grant, origin }),
    ...consentRoutes({ db: http.db, grantKey: http.keys.grant, origin, http: metadataHttp }),
    ...connectedAgentRoutes({ grantKey: http.keys.grant }),
    ...standingApprovalRoutes({ providers }),
    ...reviewRoutes({ http, providers, signer, mailer, deletionLog }),
    ...onboardingRoutes(),
    ...webhookRoutes({ broker }),
    ...workspaceExportRoutes(exportFiles),
    ...workspaceDeletionRoutes({ db: http.db, log: deletionLog }),
    ...instanceRoutes({ http, providers, cronTasks, broker }),
    ...channelRoutes({
      db: http.db,
      keys: http.keys,
      broker,
      providers,
      publicBaseUrl: http.publicBaseUrl,
      clock: http.clock,
      onBrandMoved,
    }),
    ...metaRoutes({
      db: http.db,
      broker,
      subjectKey: http.keys.metaSubject,
      publicBaseUrl: http.publicBaseUrl,
    }),
  ];
  const mcp = mcpRoutes({ routes: routes.map((bound) => bound.route) });
  return [...routes, ...mcp];
}
