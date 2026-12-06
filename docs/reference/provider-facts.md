# Provider facts

Checked against official platform documentation on 2026-10-21. Platforms change: re-verify every fact before building or changing a provider, and update the date here.

**Instagram** (Instagram Login on `graph.instagram.com`, v26.0)

Instagram section re-verified 2026-10-23 (Business Login guide, OAuth and token references, `/me`, content publishing, container, publishing-limit and error references, changelog, Unified Login and migration guides).
- **Setup status.** Meta now recommends the Instagram API with Unified Login for new integrations, and new features ship only there. Existing Instagram Login integrations keep working, with no end date announced.
  - Docs disagree on new apps: the migration guide says newly created apps can't set up Instagram Login, while the create-an-app guide still adds "API setup with Instagram login" automatically.
  - Unified Login is a different flow: the Facebook Login for Business dialog (`www.facebook.com/dialog/oauth` with `config_id`), the Meta app id and secret, a Business Integration System User token (expiry set per configuration), `graph.facebook.com`, `instagram_*` permissions, and account ids from `GET /me/assigned_instagram_accounts`. The app must be owned by a business portfolio, and so must each client account. Instagram User tokens don't carry over: every client reconnects once.
- **Login.** Business Login for Instagram needs no linked Facebook Page. Scopes: `instagram_business_basic,instagram_business_content_publish` (the old `business_*` values stopped working 2025-01-27).
  - Authorize: the host differs between pages: `www.instagram.com/oauth/authorize` in the guide, `api.instagram.com/oauth/authorize` in the reference.
- **First comment** (M66), checked 2026-10-28. `POST /<IG_MEDIA_ID>/comments?message=…` creates a comment and returns `{id}`. With Instagram Login the host is `graph.instagram.com` and the permissions are `instagram_business_basic` and `instagram_business_manage_comments`. Comments on live video aren't supported. M66 gives no length, hashtag or mention limits for a comment.
  - Kronaut: the first comment goes on image, carousel and reel posts. It is checked against the post type's caption limits, Kronaut's own choice since the comment limits are undocumented. New connections request `instagram_business_manage_comments`; only accounts whose granted permissions include it get the comment. A comment whose create call is ambiguous is not matched against the media's comments, so it ends `unconfirmed`.
  - Params: `client_id` (the Instagram app id, not the Meta app id), `redirect_uri` (must exactly match a dashboard entry, which may have gained a trailing slash), `response_type=code`, `scope` (comma-separated or URL-encoded space-separated) and an optional `state`, which is echoed back on the redirect.
  - `force_reauth=true` makes the user enter Instagram credentials even when logged in; Meta recommends it (2025-06-14). `enable_fb_login` (default `true`) was deprecated 2025-06-14 and re-added 2026-02-06. Don't depend on it.
  - Success: `?code=…#_`. The `#_` is not part of the code; it is a fragment, so a server never receives it, but strip it if present. The code is single-use and lives 1 h.
  - Denial: `error=access_denied`, `error_reason=user_denied`, `error_description=The+user+denied+your+request`. Whether `state` is echoed on denial is undocumented (the sample omits it).
  - Since 2026-09-28 the flow's 400 "Session Invalid" error names the underlying reason (checkpointed, unconfirmed); the format is undocumented.
- **Code exchange.** `POST https://api.instagram.com/oauth/access_token` with form fields `client_id`, `client_secret` (the Instagram app secret), `grant_type=authorization_code`, `redirect_uri` (identical to the authorize one) and `code`.
  - The guide's sample response is `{data: [{access_token, user_id, permissions}]}`, with `permissions` a comma-separated string. No reference page confirms the shape, so accept both wrapped and flat. Check that `permissions` contains `instagram_business_content_publish`.
  - Errors are `{error_type, code, error_message}` (e.g. `OAuthException`, `400`, "Matching code was not found or was already used"), not the Graph envelope.
- **Tokens.** The short-lived token (1 h) becomes a long-lived one (60 days) through `GET https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=…&access_token=…`, which needs the app secret and so runs server-side only. Response: `{access_token, token_type: "bearer", expires_in}` (5,184,000 s in the sample).
  - `GET https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=…` needs no secret. It works only on unexpired long-lived tokens at least 24 h old whose user granted `instagram_business_basic`, and grants 60 days from the refresh. Same response shape. A token not refreshed within its 60 days can't be refreshed any more.
  - Store the returned `expires_in`. Whether a refresh rotates the token string is undocumented, so persist whatever comes back.
- **Revocation and callbacks.** No token-revocation endpoint is documented for Instagram Login. Business login settings take a Deauthorize callback URL and a Data deletion request URL; their Instagram payloads, and which secret signs them, are undocumented.
  - Meta's generic data deletion callback is an HTTPS `POST` with a `signed_request` (HMAC-SHA256 with the app secret) carrying an app-scoped `user_id`. It must answer `{url, confirmation_code}`, where `url` shows the deletion status. Every app needs either this callback or a deletion-instructions URL. Re-checked 2026-10-29 (M27): the body is form-encoded, `signed_request` is `<sig>.<payload>` in base64url, the HMAC runs over the encoded payload, and the payload has `algorithm`, `expires`, `issued_at` and `user_id`. Meta sends an alert listing pending user ids every 21 days and asks for prompt deletion; proof is not required. The Instagram and Threads pages (T-use-case, checked 2026-10-29) say only that Meta pings the deauthorize and deletion URLs, so Kronaut assumes the same format keyed by each product's own app secret (ADR-0057).
- **`appsecret_proof`.** Documented only for the Graph API (HMAC-SHA256 of the token keyed with the app secret; required only when "Require App Secret" is on). Undocumented for `graph.instagram.com`, as is which secret (Instagram or Meta app) would key it. Don't rely on it.
- **Account id.** Read `GET https://graph.instagram.com/v26.0/me?fields=user_id,username`. Its `user_id` is the professional account id (`<IG_ID>`, also the `id` in webhooks); `id` is app-scoped. The code exchange calls its own `user_id` "Instagram-scoped" and "app-scoped", so don't store it as the account id.
  - Other fields: `name`, `account_type` (`Business` or `Media_Creator`), `profile_picture_url`, `followers_count`, `follows_count`, `media_count`.
  - The get-started sample also wraps `/me` in `data[]`; accept both shapes.
- **Version.** v26.0 was released 2026-07-29, is still the latest, and has no expiry date yet. A version stays usable until 2 years after its successor ships. Put the version in the path: unversioned calls fall back to an app-level default. The OAuth and token endpoints are documented unversioned.
- **Publish flow.**
  - Single image: `POST /<IG_ID>/media {image_url, caption, alt_text, is_ai_generated}`, with no `media_type`.
  - Carousel: one child container per item `{image_url, is_carousel_item: true, alt_text}`, then the parent `{media_type: 'CAROUSEL', children, caption, is_ai_generated}`. `is_ai_generated` on a child is an error. `caption` on a child is "not supported"; whether it errors is undocumented.
  - Since 2026-09-28, a Facebook-Login-only parameter (such as branded content or caption add-ons) sent to `graph.instagram.com` returns 400 instead of being ignored.
  - Poll `GET /<container>?fields=status_code,status` (`IN_PROGRESS`, `FINISHED`, `ERROR`, `EXPIRED`, `PUBLISHED`) once per minute, for ≤5 min by default. On `ERROR`, `status` holds the error subcode. `9007/2207027` means not ready yet.
  - `POST /<IG_ID>/media_publish {creation_id}` returns `{id}`. There is no idempotency key. A response that carries `config_issue` (`CAPTION_NOT_ATTACHED` or `USER_TAGGING_FAILURE`) is still a success: the media is live without that part.
- **Verify with the container.** The container `status_code` includes **PUBLISHED**. After an ambiguous `media_publish`, polling the container id is a proof of publish, so `verify.mode` is `status_by_ref`, not `list_recent_match`.
  - The container does not link to the media id. Recover it from `GET /<IG_ID>/media?fields=id,timestamp,media_type,permalink,alt_text`; `media_product_type` is Facebook Login only (see Telling reels apart). The caption is not readable under Instagram Login.
  - Graph error 506 "Duplicate Post" is not documented for Instagram.
  - **FINISHED after a send** (M1, M9, M11, M20, checked 2026-11-28). `FINISHED` means "The container and its media object are ready to be published" and `PUBLISHED` "The container's media object has been published". None of these pages says how long a container can still read `FINISHED` after a `media_publish` that went through, or what a second `media_publish` with the same `creation_id` does (rejected, ignored or a second post): no error code covers an already-published container, and there is no idempotency key. The only timing guidance is to poll the status once a minute for at most 5 minutes.
  - Kronaut (an assumption, not a documented fact): `ERROR` and `EXPIRED` prove the media absent; `FINISHED` read 2 minutes or more after `sentAt` counts as `absent`, so the publish goes to `retry_wait/absent_verified`; earlier, or without a `sentAt`, it is inconclusive. The retry reads the container again first: `PUBLISHED` recovers the media and never sends `media_publish` again, while a container still `FINISHED` is sent once more with the same `creation_id`. A Meta-side lag longer than 2 minutes would make that a second `media_publish` on a container already being published, whose result is undocumented.
- **Publish cap.** Read `GET /<IG_ID>/content_publishing_limit?fields=quota_usage,config` before publishing instead of using a constant. The sample response is `{data: [{quota_usage, config: {quota_total, quota_duration}}]}`; the optional `since` is a Unix time at most 24 h back.
  - Docs disagree on the number: the guide's rate-limit section says 100 posts per 24 h; its carousel section, the `media_publish` reference and `quota_total` ("currently 50") say 50. The cap error is `9/2207042`.
  - Separately, 400 containers per rolling 24 h. Containers expire after 24 h.
- **Media hosting.** Meta fetches media by URL, so the URL must be public, US-ASCII, and reachable for the whole attempt: at least until the container is `FINISHED`, ideally until the publish is verified. Fetch timeout, redirect handling, user agent and source IPs are undocumented. Resumable upload exists only with Facebook Login, not IG Login.
- **Errors.** Expired or revoked tokens follow Graph code `190` (subcodes 458–492). `24/2207006` and `36001/2207005` can also mean an expired token.
  - `-2/2207003` (download too slow) is retryable. `-2/2207020` means the container expired: create a new one.
  - `24/2207008` is temporary: retry 1–2 times over 30 s–2 min, and only if the container is not `PUBLISHED`; then create a new container.
  - `9004/2207052`: the media URL could not be fetched. `25/2207050`: the account is restricted until the user acts in the Instagram app. `4/2207051`: suspected spam.
  - `36004/2207010`: caption too long; since 2026-09-28 the message reports the length and the maximum.
- **Composer limits.**
  - Images must be JPEG ≤8MB (no MPO or JPS), with an aspect ratio of 4:5–1.91:1. Widths outside 320–1440 are rescaled, not rejected. Non-sRGB images are converted to sRGB.
  - Reels: 3s–15min, ≤300MB.
  - Stories video ≤60s/100MB.
  - Carousel ≤20 items, no Reels; children are cropped to the first item's ratio (1:1 by default). The error table still says 2–10.
  - Caption ≤2,200 characters (counting unit undocumented), ≤30 hashtags, ≤20 mentions.
  - `alt_text` ≤1,000 characters, images only (single image or carousel image child), since 2025-03-24. `is_ai_generated` since 2026-06-22, available under Instagram Login.
- **Operator setup.** Every self-hosted operator needs their own Business-type Meta app, a registered redirect URI and a public Instagram professional account added as an Instagram Tester. But see Setup status: a new app may not be offered Instagram Login at all.
  - An app that serves only accounts the operator owns or manages needs Standard Access only, with no App Review. Going Live needs a business that has completed Business Verification.
  - There is no delete API under Instagram Login: `DELETE /<IG_MEDIA_ID>` is Facebook Login only.


Instagram video facts checked 2026-10-27 (M1, M2, M11, M15).
- **Reels only.** `media_type=VIDEO` stopped working on 2023-11-09; a single video is a Reel: `POST /<IG_ID>/media {media_type: REELS, video_url, caption, share_to_feed, cover_url | thumb_offset}`. Instagram pulls `video_url`; poll `status_code`, then `media_publish`. Resumable upload is only for Facebook Login for Business apps.
- `share_to_feed: true` shows the Reel in Feed and the Reels tab.
- **Limits** (M2): MOV or MP4, moov atom at the front, no edit lists; H.264 or HEVC, progressive, closed GOP, 4:2:0, 23–60 fps, ≤1920 px wide, aspect 0.01:1–10:1 (9:16 recommended), VBR ≤25 Mbps; AAC ≤48 kHz, mono or stereo, 128 kbps; 3 s–15 min; ≤300 MB.
- **Cover:** `cover_url` (JPEG ≤8 MB, sRGB) or `thumb_offset` in ms; `cover_url` wins. Alt text isn't supported for Reels.
- **Errors** (M11): `-2/2207003` (download too slow) and `-1/2207053` (unknown upload error; make a new container) are retryable; `352/2207026` (format), `1/2207057` (thumb offset) and `9004/2207052` (URL not fetchable) are permanent.
- **Carousel:** a video child is `{media_type: VIDEO, video_url, is_carousel_item: true}`; its limits are undocumented.
- Kronaut: post type `reel` publishes one MP4 (≤300 MB, 3 s–15 min, aspect 0.01:1–10:1) as `{media_type: REELS, video_url, share_to_feed: true, caption, is_ai_generated}`, with no alt text and no cover, so Instagram picks the frame. The container is polled every minute for up to 20 min. `2207053` drops the container and creates a new one; `2207026` fails as `video_format_unsupported`. Recovery takes every `media_type` `VIDEO` among the 10 newest media with a timestamp from 2 min before the send onwards. It accepts one only if it is the only such video, its timestamp lies from 30 s before to 2 min after `sentAt` (30 s clock skew; the upper end matches the 2 min `FINISHED_LAG` after which verification calls a container absent), and it has no `alt_text` (Kronaut sends none, and M12 describes `alt_text` for images). Anything else leaves the publish `unconfirmed`: two videos, a lone video outside that window, one with alt text or without a readable timestamp, and a reel without a send time. Since Instagram Login can't read `caption` or `media_product_type`, a foreign video posted inside that 2.5 min window while the reel isn't listed yet is still accepted as the reel. Not used, checked 2026-11-28: the permalink shape (M12 only calls it a "Permanent URL to the media", with no format) and `is_shared_to_feed` (M12: "For Reels only", not marked Facebook Login only, but hand-posted reels can be shared to feed too). M12 calls `timestamp` the "creation date"; whether a reel's timestamp is its publish time or its container's creation time is undocumented, and the window assumes the publish time.
- **Telling reels apart** (M1, M12, checked 2026-10-29). A published reel reads back as `media_type` `VIDEO`; M1 says to request `media_product_type` (`AD`, `FEED`, `STORY`, `REELS`) to tell a reel apart, but M12 marks that field "Available for Instagram API with Facebook Login only". Whether Instagram Login omits it or rejects the request is undocumented, so Kronaut never asks for it. `caption`, `saved_count`, `shares_count` and `total_views_count` carry the same mark.

**Facebook Page** (Facebook Login and the Pages API on `graph.facebook.com`, v26.0)

Checked 2026-10-27 against M4–M8, M16, M26 and M28–M58. "Undocumented" means none of those pages say it.
- **Version.** v26.0 was released 2026-07-29, is the latest, and has no expiry date yet. v25.0 runs until 2028-07-29. A version stops working 2 years after its successor ships, and calls to an expired one fall through to the next oldest usable version. Unversioned calls use the app-dashboard default, so always put the version in the path; the login dialog is versioned too (`/v26.0/dialog/oauth`). (M16, M28)
- **App setup.** The Pages API docs assume Facebook Login for Business (FLfB), which new Business-type and use-case apps get automatically. (M29, M37)
  - The "Manage everything on your Page" use case forces `business_management`, `pages_show_list` and `public_profile` in as required permissions. (M38)
  - FLfB replaces `scope` with a dashboard `config_id`; in the manual flow `scope` "can still be included" but isn't recommended. FLfB is all-or-nothing: every requested permission must be granted, or the app gets none. (M37)
  - FLfB user tokens use the implicit grant by default and "can support authorization code grant". The manual flow's `response_type=code` is the default. (M30, M37)
- **Login dialog.** `GET https://www.facebook.com/v26.0/dialog/oauth` with `client_id`, `redirect_uri` and `state` (required; echoed back), plus `response_type` and `scope` (comma- or space-separated). (M30)
  - `auth_type=rerequest` re-asks for declined permissions; without it a declined permission is never asked again. `auth_type=reauthorize` restores expired data access. (M30, M39)
  - Strict Mode: `redirect_uri` must exactly match a Valid OAuth Redirect URI, params included; only `state` is ignored. (M31)
  - Denial: `?error_reason=user_denied&error=access_denied&error_description=Permissions+error.` Whether `state` is echoed on denial is undocumented. (M30)
  - PKCE is not documented for this flow.
- **Code exchange.** `GET https://graph.facebook.com/v26.0/oauth/access_token?client_id&redirect_uri&client_secret&code`, with the dialog's `redirect_uri`. Success: `{access_token, token_type, expires_in}`; the failure shape is undocumented. (M30)
  - Code lifetime and single use are not in current docs; a 2012 post says "once" and "within 10 minutes" (M40). Exchange immediately and never retry with the same code.
- **Long-lived user token.** `GET https://graph.facebook.com/v26.0/oauth/access_token?grant_type=fb_exchange_token&client_id&client_secret&fb_exchange_token={short-lived}` returns `{access_token, token_type, expires_in}`, lasting "about 60 days" (the short-lived one lasts one to two hours). Don't depend on either lifetime. An expired token can't be exchanged, and no refresh endpoint is documented: an expired user token means a new login. (M7, M32, M39)
- **Page token.** `GET /v26.0/me/accounts` with a long-lived user token gives Page tokens that "do not have an expiration date and only expire or are invalidated under certain conditions". (M7)
  - Docs disagree: other pages say Page tokens "have an expiration time" or call the `/accounts` token "short-lived". Read `expires_at` from `debug_token` instead of assuming; whether `expires_at: 0` means "never" is undocumented. (M29, M33, M34, M41)
  - A Page token is "unique to each Page, admin, and app combination". (M32)
  - Invalidation is not announced. Documented triggers: logout or password change (`190/460`), de-authorization (`190/458`), a checkpointed or unconfirmed user (`459`, `464`), losing the Page role (`190/492`), security events, and a token leaked to a public GitHub repo. Without the SDKs, check validity "at least daily". (M4, M31, M42, M43)
- **Token check.** `GET /v26.0/debug_token?input_token=…&access_token={app-id}|{app-secret}` returns `app_id`, `user_id`, `is_valid`, `expires_at`, `scopes` and `granular_scopes`; `granular_scopes[].target_ids` lists the granted Page ids and is omitted when a permission covers all of them. (M30, M41)
- **Permission expiry.** Data access expires 90 days after the user was last active, but `pages_*` permissions and `business_management` don't. Separately, a permission the app doesn't use for 90 days "may expire", so a Page with no posts for 90 days may lose `pages_manage_posts`. (M39, M45)
- **Permissions.** Publishing text, link, photo and multi-photo posts needs a Page token from someone with the `CREATE_CONTENT` task, plus `pages_manage_posts`, `pages_read_engagement` and `pages_show_list` (each depends on the next). (M35, M36, M46)
  - Reading `/{page-id}/feed` also needs `pages_read_user_content`. `business_management` isn't needed to publish. (M34, M35)
  - The Posts guide lists more (`pages_manage_engagement`, `pages_read_user_engagement`, and the `MANAGE` and `MODERATE` tasks). (M8)
- **First comment** (M67), checked 2026-10-28. `POST /{object-id}/comments` "publish[es] new comments to any object"; the publishing list includes PagePost, Photo, Post and Video. One of `message`, `attachment_id`, `attachment_share_url`, `attachment_url` or `source` is required. The caller needs a Page token from someone with the `MODERATE` task, or `pages_manage_engagement`. The response is `{id}`. M67 gives no length limit.
  - Kronaut: the first comment is text-only `message`, on both feed posts and reels (a reel is a Video object), commenting as the Page with its Page token. It is checked against the post type's text limits, Kronaut's own choice. New connections request `pages_manage_engagement`; only Pages whose `debug_token` scopes include it get the comment. An ambiguous create is not matched against the object's comments, so it ends `unconfirmed`.
  - Get Started lists `pages_manage_read_engagement`, which isn't a real permission. (M33)
- **Review and access.** Every Page permission needs App Review before live use. Standard Access needs no review but works only for people with a role on the app; Advanced Access needs App Review for each permission plus Business Verification. Apps in Development mode can request any permission from people with a role on the app; Business apps have no app modes. (M6, M29)
  - So a self-hoster posting to Pages they manage, logged in as an app admin, developer or tester, needs no review. Serving anyone else needs Advanced Access, and FLfB adds Ongoing Review. (M6, M29, M37)
- **Page selection.** The dialog lets people share only some of their Pages and change that later. `/me/accounts` returns the Pages the person "has permitted your app to access". (M29, M45, M47)
- **`GET /me/accounts`.** The default object has `access_token`, `category`, `category_list`, `name`, `id` and `tasks` (`ANALYZE`, `ADVERTISE`, `MODERATE`, `CREATE_CONTENT`, `MANAGE`, …); admins get every task. (M7, M29, M34)
  - Request extra fields explicitly, such as `link` ("The Page's Facebook URL") and `username`. `access_token` is returned only to a role "other than Live Contributor". (M48)
  - Paging is cursor-based and ends only when `paging.next` is absent. A page may hold fewer than `limit` results, or none with a `next` link. (M7, M47, M49)
- **Text and link post.** `POST /v26.0/{page-id}/feed {message, link}`; one of the two is required. The response `{id}` is `{page-id}_{post-id}`. There is no idempotency key. A `link` the app can't see fails the post (`1609005`). (M4, M8, M33, M35)
- **Photos.** `POST /v26.0/{page-id}/photos {url | source, caption, alt_text_custom}` returns `{id, post_id}`; `message` is deprecated in favour of `caption`. (M8, M36)
  - Multi-photo: upload each with `published=false`, then `POST /{page-id}/feed {message, attached_media[n]={"media_fbid":"…"}}`. Unused unpublished photos are deleted after about 24 hours. The maximum count is undocumented. (M36)
  - Formats: JPEG, BMP, PNG, GIF and TIFF, at most 10MB; PNGs over 1MB "may appear pixelated". (M36)
  - Alt text: `alt_text_custom`, an "Accessible alternative description for an image". Its maximum length is undocumented; Kronaut caps it at 1,000 UTF-16 units, Instagram's documented limit, and the provider re-checks it before uploading. Whether alt text set on an unpublished photo carries over to the `attached_media` post is undocumented. (M36, checked 2026-10-27)
  - Combining `link` with photos is undocumented: put the URL in the text.
  - Kronaut uploads each photo unpublished as `multipart/form-data` (`source`) and attaches it to the feed post with `attached_media`, even for a single image, then verifies through `published_posts`.
- **Text limits.** The message length is not documented; Kronaut uses 63,206 UTF-16 units. Mentions are `@[page-id]`; tag offsets count code points. (M35, M50)
- **Verification.** `GET /v26.0/{page-post-id}?fields=id,permalink_url,created_time,message,is_published,status_type`; `created_time` may be a UNIX timestamp or ISO 8601, so parse both. The error for a missing post is undocumented. (M50)
  - `list_recent_match` reads `GET /{page-id}/published_posts?fields=id,message,created_time,permalink_url&limit=25` (or `/feed`, which also returns unpublished posts). `limit` is at most 100. (M35, M51)
- **Errors.** Envelope `{error: {message, type, code, error_subcode, error_user_title, error_user_msg, fbtrace_id}}`. (M4)
  - Retry with wait: `1`, `2`, `4`, `17`, `341`. Permissions: `3`, `10`, `200–299`, `283`, `1/2853006` (no task on the Page), `190/2069032` (a Page token is required). (M4, M36, M52)
  - Auth: `190` with subcodes `458`, `459`, `460`, `463`, `464`, `467` or `492`; `102`, or `OAuthException` without a subcode, also means a new token. (M4)
  - `368` (blocked for policy violations): never auto-retry a `public` step. **`506` "Duplicate Post"** maps to `duplicate`. `100` and `324` are permanent. `is_transient` is undocumented: don't key retries on it. (M4, M36)
- **Rate limits.** Page-token calls use Business Use Case limits: 4,800 calls per 24 hours times the number of engaged users, per Page. Throttling returns `80001` (Page token) or `32` (user or app token); platform codes are `4`, `17` and `613`. `X-Business-Use-Case-Usage` reports usage and `estimated_time_to_regain_access` (minutes). Calls made while throttled extend the block. (M5)
  - Kronaut keeps one `account` bucket, `page_calls_day`: 4,800 per 24 h (one engaged user), one unit per post.
- **`appsecret_proof`.** Optional unless "Require App Secret" is on, which then fails every call without it. Docs disagree on the formula: `hex(HMAC-SHA256(key=app_secret, msg=access_token))` (M26), or the same over `access_token|unix_time` with `appsecret_time`, valid 5 minutes (M31). Kronaut sends the M26 form on every call made with a user or Page token. (M26, M31)
- **New Pages Experience.** `/feed`, `/published_posts`, `/photos` and Page posts are supported for it; all classic Pages are being migrated. (M35, M36, M48, M50, M51)
- **2025–2026 changes.** Nothing changes publishing or tokens. v26.0 deprecates some NPE Page fields; from 2026-10-27 `pretty`, `debug`, `date_format`, root `GET /?ids=` and ETags are gone on all versions. Page insights metrics (impressions, reach) were removed in v25.0. (M53–M58)
- **Deletion.** `DELETE /{page_post_id}` returns `{success: true}` (M8), but the Page Post reference says only select developers may use it (M50).


Facebook Page video facts checked 2026-10-27 (M59–M64); the Reels facts were re-checked 2026-10-28 (M60, M62, M65).
- **Reels** (M60, M62): `POST /{page-id}/video_reels upload_phase=start` → `{video_id, upload_url}`; upload to `https://rupload.facebook.com/video-upload/v26.0/{video_id}` with `Authorization: OAuth <page token>`, `offset` and `file_size` and a binary body, or a `file_url` header (pull); poll `GET /{video_id}?fields=status` (`video_status` `uploading|upload_complete|processing|ready|upload_failed|expired|error`, with per-phase detail); then `upload_phase=finish, video_state=PUBLISHED, description`. Resume by re-sending from `bytes_transfered`.
- **Reel specs** (M60): MP4; H.264, H.265, VP9 or AV1; 9:16, ≥540×960 (1080×1920 recommended); 24–60 fps fixed, closed GOP of 2–5 s; AAC-LC stereo 48 kHz ≥128 kbps; **3–90 s**; maximum size undocumented. **30 API-published Reels per Page per 24 h.**
- **Reel errors** (M60): `1363040` aspect ratio, `1363127` resolution, `1363128` duration, `1363129` frame rate; upload errors `OffsetInvalidError`, `PartialRequestError`, `ProcessingFailedError`.
- **Feed video** (M59, M61, M64): Resumable Upload API plus `/{page-id}/videos`; its size, duration and codec limits are undocumented, and M64 calls `graph-video.facebook.com` deprecated while M59 still publishes through it. Kronaut doesn't use it (ADR-0054).
- **Cover:** `POST /{video_id}/thumbnails {source, is_preferred: true}`, image ≤10 MB (M63). Alt text for video is undocumented.
- **Reels details** (M60, M62, M65):
  - Permissions are the photo-post set: `pages_show_list`, `pages_read_engagement` and `pages_manage_posts`, with a Page token from someone with `CREATE_CONTENT`.
  - `start` returns `{video_id, upload_url}`. The upload returns `{success: true}`. `file_url` takes an http(s) URL; a file blocked by robots.txt for Facebook's user agent, or an fbcdn URL, is rejected.
  - Status JSON: `status.video_status` plus `uploading_phase {status, bytes_transfered}`, `processing_phase {status, error}` and `publishing_phase {status, publish_status, publish_time, error}`. Phase `status` is `not_started|in_progress|completed|error`; examples also show `complete`. `publish_status` is `draft|published|scheduled|error`.
  - `finish` takes `video_id`, `video_state` (`DRAFT|PUBLISHED|SCHEDULED`), `description`, `title`, `scheduled_publish_time` (10 min to 29 days ahead) and `is_ai_generated`. The guide shows `{success: true}`; the reference also lists `post_id` and `message`. Publishing finishes after the call, behind copyright checks that "can take a couple of minutes".
  - `GET /{page-id}/video_reels` is not supported. The Video node documents no `permalink_url` or `post_id`, so the video id is the only documented handle.
  - Reels published as a Page story are capped at 60 s. Description length and file size are undocumented. Errors also include `6000` (upload problem, try another file).
- Kronaut publishes one master MP4 as the `reel` post type: exactly 9:16, at least 540×960, 3–90 s, at most 60 fps, within the 300 MB upload cap. It starts the upload, has Facebook pull the signed media URL with `file_url`, and waits for `uploading_phase` to complete before `finish` with `video_state=PUBLISHED`. It then polls the status every 30 s for up to 20 min until `publish_status` is `published`. The remote id is the video id, and the link is `https://www.facebook.com/{video_id}`. `is_ai_generated` follows the media's AI flag; no title, cover or schedule is sent.
- The 30 Reels per Page per day cap isn't pre-checked: Kronaut's rate buckets cover every post type, so a Reels-only bucket would also cap photo posts. Facebook's rejection goes through the normal error mapping.
- Error mapping: `1363040`, `1363127`, `1363128`, `1363129` and `6000` are permanent with their own codes, whether they arrive as `code` or `error_subcode`, and also after the public step. A pull upload that fails with `OffsetInvalidError`, `PartialRequestError` or `ProcessingFailedError` in its body is transient. Neither the envelope for the 13630xx codes nor the rupload error body is documented, so both are matched loosely.

**Threads** (Threads API on `graph.threads.com`, v1.0)

Auth facts verified 2026-10-26 (T3–T6). Publishing facts checked 2026-10-26 against T1, T2, T7 and T8. The same day, the caps, the 500-character limit, the image limits and carousel 2–20 were re-checked against T2; the other composer limits were not.
- **Hosts.** Both are **`.com`**: authorize on `threads.com`, the API on `graph.threads.com` (base `https://graph.threads.com/v1.0`).
- **App credentials.** The Meta app shows two app ids and two secrets; Threads uses the **Threads app id and Threads app secret** (T5).
- **Authorize** (T3). `GET https://threads.com/oauth/authorize` with `client_id` (the Threads app id), `redirect_uri` (must exactly match the app settings), `scope` (comma-separated or URL-encoded space-separated; `threads_basic` is required), `response_type=code` and an optional `state`, echoed back on the redirect.
  - Success: the redirect's code ends with **`#_`, which is not part of the code**: strip it. A code lives 1 h and is single-use.
  - Denial: `error=access_denied`, `error_reason=user_denied`, `error_description=The+user+denied+your+request` (the parameter table misspells it `acceess_denied`).
- **Code exchange** (T3). `POST https://graph.threads.com/oauth/access_token` with form fields `client_id`, `client_secret`, `code`, `grant_type=authorization_code` and `redirect_uri`. Response `{access_token, token_type: "bearer", user_id}`, a short-lived token (1 h).
  - The sample `user_id` is a JSON number above 2^53, so it can't be read safely as a JS number; take the account id from `/me` instead.
  - Errors are `{error_type: "OAuthException", code: 400, error_message}` (e.g. "Matching code was not found or was already used"), not the Graph envelope.
- **Long-lived token** (T4). `GET https://graph.threads.com/access_token?grant_type=th_exchange_token&client_secret=…&access_token=<short-lived>`, server-side only. Response `{access_token, token_type, expires_in}`; valid 60 days. An expired short-lived token can't be exchanged.
- **Refresh** (T4). `GET https://graph.threads.com/refresh_access_token?grant_type=th_refresh_token&access_token=…`, no secret. The token must be at least 24 h old and unexpired, and the user must have granted `threads_basic`. It returns a new `access_token` valid 60 days from the refresh, same shape. A token not refreshed within its 60 days can't be refreshed any more.
- **Profile** (T6). `GET /v1.0/me?fields=id,username,name,threads_profile_picture_url` (also `threads_biography`, `is_verified`) needs `threads_basic`. `id` is a string in the sample.
- **Scopes requested:** `threads_basic,threads_content_publish,threads_manage_replies` (the last since 2026-10-28, for reply chains).
- **Testers** (T5). Without App Review, only Threads Testers (App roles > Roles > Add People) can grant permissions; each accepts under Account Settings > Website permissions. The docs describe adding the Threads use case when the app is created, not on an existing app.
- **Publishing** (T1, T8). Permissions `threads_basic` and `threads_content_publish`.
  - Create a container: `POST /{threads-user-id}/threads` with `media_type` `TEXT`, `IMAGE`, `VIDEO` or `CAROUSEL`. `text` is required for `TEXT` and optional otherwise; `image_url` and `video_url` must be publicly reachable (Kronaut sends a signed media URL). Carousel items carry `is_carousel_item=true`; the carousel container takes `children`, the comma-separated item container ids. The response is `{id}`; ids are kept as strings.
  - Publish: `POST /{threads-user-id}/threads_publish` with `creation_id`, returning `{id}` (for a carousel, the album id). The docs recommend waiting about 30 s after creating a container, so Kronaut returns `pending` for 30 s before its first status read.
  - Read one post: `GET /{media-id}?fields=id,permalink,timestamp`. List own posts: `GET /{threads-user-id}/threads?fields=id,permalink,text,timestamp,media_type,children&limit=…`. Response `media_type` is `TEXT_POST`, `IMAGE`, `VIDEO`, `CAROUSEL_ALBUM`, `AUDIO` or `REPOST_FACADE` (T8). `permalink` can be missing (e.g. copyright-flagged media): the post still counts as published, without a URL.
- **Container status** (T7). `GET /{container-id}?fields=status,error_message`. `status` is `IN_PROGRESS`, `FINISHED`, `PUBLISHED`, `ERROR` or `EXPIRED` (not published within 24 h). `error_message` values are `UNKNOWN` plus video-only codes (`FAILED_DOWNLOADING_VIDEO`, `INVALID_ASPEC_RATIO`, …). Poll once a minute for at most 5 minutes.
  - Kronaut: `ERROR` fails permanently with the `error_message`, except `UNKNOWN`, which drops the container and creates a new one, as `EXPIRED` does. Verification reads the status: `PUBLISHED` is matched against the recent-posts list on text, `media_type` and the carousel's children count; `FINISHED` more than 2 minutes after the send is `absent`.
  - The error response format is not documented; T1 only names the code `THREADS_API__LINK_LIMIT_EXCEEDED`, so Kronaut looks for that string anywhere in the error body.
- **Caps.** 250 posts/24h (a carousel counts as one), 1,000 replies/24h, 100 deletes/24h, enforced at `threads_publish`. Usage is at `threads_publishing_limit` (`quota_usage`, `config.quota_total`, `config.quota_duration`); Kronaut doesn't read it yet and relies on its local `publishes_day` bucket.
- **Replies** (T10), checked 2026-10-28. A reply is a container like any post: `POST /me/threads` with `media_type`, `text` and `reply_to_id` (the id of the post or reply being answered), then `threads_publish` with `creation_id`, returning the reply's media `id`. `reply_to_id` needs the `threads_manage_replies` permission. Replying into a thread is allowed when you own its root post. T10 names no limit on chain length; replies count against the 1,000 replies/24h cap.
  - Kronaut: reply chains are text-only (`TEXT`), each reply answers the previous item, and chains are capped at 24 replies, Kronaut's own cap. New connections request `threads_manage_replies`; an account connected without it publishes the main post only until it reconnects. Replies take a unit from the same per-account bucket as posts, which is stricter than Threads' separate reply cap.
  - Verification: the recent-posts list isn't documented to include replies, so a reply whose container reads `PUBLISHED` after an ambiguous publish is inconclusive and ends `unconfirmed`. `ERROR`, `EXPIRED` and an unpublished `FINISHED` container still prove it absent.
- **Composer limits.**
  - 500 characters, with emoji counted as UTF-8 bytes. Kronaut's `threads` counting: per grapheme cluster of the NFC text, a cluster containing an `Extended_Pictographic` or Regional Indicator code point, U+FE0F (emoji presentation) or U+20E3 (keycap) counts as the UTF-8 byte length of the whole cluster, any other cluster as 1 (😀 = 4, 🇸🇰 = 8, 1️⃣ = 7, a ZWJ family = 25, `čaká` = 4). It errs towards over-counting.
  - **≤5 unique links** in `text` (T1). Since 2025-12-22, more fail at container creation with `THREADS_API__LINK_LIMIT_EXCEEDED`; Kronaut maps it to `permanent` `too_many_links`.
    - Checked 2026-10-27 against T1. Every unique URL in `text` counts, and bare domains count too: T1's examples treat `www.facebook.com` as a link. A `link_attachment` URL that differs from the text's URLs counts as one more; Kronaut doesn't send `link_attachment`.
    - Kronaut sets `maxLinks: 5` and blocks a 6th link in the composer and at schedule and claim time. It counts every bare `name.tld` token as a link on purpose (`node.js` included), so it may reject a post Threads would take but never accepts one Threads rejects.
  - One `topic_tag` of 1–50 characters.
  - Carousel 2–20 items.
  - Images JPEG or PNG, ≤8 MB, aspect ratio up to 10:1, width 320–1440 (rescaled, not rejected).
  - Video ≤5 min/1GB.
- **Verification.** Publish and delete webhooks (2026-04) can confirm `unconfirmed` posts.


Threads video facts checked 2026-10-27 and re-checked 2026-10-28 (T1, T2, T7, T8, T9).
- `POST /{user}/threads {media_type: VIDEO, video_url, text, alt_text}`, poll `status`, then `threads_publish`. Pull only. Kronaut publishes one video as the `video` post type, with the same 5-minute polling window as images; carousels with video are out of scope (ADR-0054).
- **Limits** (T2): MOV or MP4, moov atom at the front, no edit lists; H.264 or HEVC, progressive, closed GOP, 4:2:0, 23–60 fps, ≤1920 px wide, aspect 0.01:1–10:1, VBR ≤100 Mbps; AAC ≤48 kHz, mono or stereo, 128 kbps; longer than 0 s and ≤300 s; ≤1 GB.
- `alt_text` covers images and videos, ≤1,000 characters (T9). No cover parameter.
- Video errors in `error_message` (T7): `FAILED_DOWNLOADING_VIDEO`, `FAILED_PROCESSING_AUDIO`, `FAILED_PROCESSING_VIDEO`, `INVALID_ASPEC_RATIO`, `INVALID_BIT_RATE`, `INVALID_DURATION`, `INVALID_FRAME_RATE`, `INVALID_AUDIO_CHANNELS`, `INVALID_AUDIO_CHANNEL_LAYOUT`, `UNKNOWN`.
- Carousels mix images and videos in 2–20 items (T1).

**Bluesky**

Bluesky re-verified 2026-10-23 (specs, guides, lexicons, live AS/PDS metadata and error responses).
- **Discovery.** handle → DID → DID document → PDS → `GET <pds>/.well-known/oauth-protected-resource` → its single `authorization_servers` entry (a bare https origin) → `GET <as>/.well-known/oauth-authorization-server`. The AS `issuer` must equal the origin it was fetched from. Both documents must answer 200 JSON, with no redirect. Bluesky-hosted PDSes (such as `*.host.bsky.network`) point to `https://bsky.social`.
  - Handles: lowercase them first. Resolve with DNS TXT `_atproto.<handle>` = `did=<did>` (ignore other TXT values; two different DIDs fail) or `GET https://<handle>/.well-known/atproto-did` (2xx, `text/plain`, bare DID, redirects allowed). The two may run in parallel; prefer DNS on conflict.
  - Check both directions: the DID document's `id` equals the DID, and its first valid `at://` entry in `alsoKnownAs` is the handle.
  - `did:plc`: `GET https://plc.directory/<did>`. `did:web`: `GET https://<host>/.well-known/did.json`, hostname only. Reject path-based `did:web`, and ports outside localhost.
  - PDS: the first `service` entry whose `id` ends in `#atproto_pds` (relative or absolute form) and whose `type` is `AtprotoPersonalDataServer`. Its `serviceEndpoint` is a bare https origin.
  - Cache identity resolution for less than 10 min during auth flows.
- **AS (bsky.social).** PAR required, PKCE S256 only, `authorization_response_iss_parameter_supported: true`, auth methods `none` and `private_key_jwt`.
  - Client-assertion and DPoP algorithms: RS256/384/512, PS256/384/512, ES256, ES256K, ES384, ES512. ES256 is the only one every AS must support; Kronaut signs with ES256.
- **Client metadata.** Served at the `client_id` URL: https, no port, status exactly 200 (no redirect), `application/json`. A confidential web client sets:
  - `client_id` (exactly the URL), `application_type: "web"` (the default), `response_types: ["code"]`, `redirect_uris` (https, exact match, no default port);
  - `grant_types: ["authorization_code", "refresh_token"]`. Without `refresh_token`, no refresh token is issued;
  - `scope`: every scope the client may ever request, including `atproto`;
  - `token_endpoint_auth_method: "private_key_jwt"`, `token_endpoint_auth_signing_alg: "ES256"`, `dpop_bound_access_tokens: true`;
  - exactly one of `jwks` (inline) or `jwks_uri` (https), never both.
  - Optional: `client_name`, `client_uri` (same hostname as `client_id`), `logo_uri`, `tos_uri`, `policy_uri`. The AS shows them only for clients it trusts.
  - Any path works. With the conventional name `oauth-client-metadata.json`, the consent page shows the domain instead of the full URL.
  - The AS caches the document and re-fetches it during every session, so the URL must stay reachable for as long as any session lives. For self-hosted installs behind a tunnel, that means the tunnel too.
- **Scopes.** `atproto` is mandatory. `transition:generic` (app-password level: any record, blobs, preferences; no DMs, no account management) is still in bsky.social's `scopes_supported`, but the spec says the transitional scopes will be deprecated and removed.
  - Granular scopes replace them. Image posting needs `atproto repo:app.bsky.feed.post?action=create blob:image/*`.
  - Bluesky's permission set `include:app.bsky.authCreatePosts` grants create on post, postgate and threadgate, plus video RPCs (only with an `aud`). A `blob:` scope can never be in a set.
  - Deleting needs `action=delete`. `putRecord` over an existing record needs `action=update`.
  - The user may grant a subset. The token's `scope` lists what was granted.
- **PAR.** `POST` form body: `client_id`, `response_type=code`, `code_challenge`, `code_challenge_method=S256`, `state`, `redirect_uri`, `scope`, `login_hint`, `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer` and `client_assertion`, plus a `DPoP` header. The session's DPoP key is used from PAR onwards.
  - `state` is random and never reused, and carries no session data. `login_hint` is the handle or DID exactly as the user typed it.
  - The response carries `request_uri`. Redirect to `authorization_endpoint?client_id=…&request_uri=…`.
- **Callback.** The query carries `state`, `iss`, and either `code` or `error`. Look up the pending request by `state`, and reject unless `iss` equals the issuer bound to it.
- **Client assertion.** A JWT with header `alg: ES256` and `kid`. Claims: `iss` = `sub` = `client_id`, `aud` = the AS `issuer` (not the endpoint URL), a unique `jti`, and `iat`. The AS must accept assertions less than 1 min old, so sign a fresh one for every PAR, token and refresh request.
- **Key binding.** The AS binds each session to the `kid`, `alg` and thumbprint of the client key used at PAR. Refreshes must use that same key, and removing the key from the metadata revokes its sessions.
  - Rotation therefore means: publish the new key, use it for new sessions only, and keep each old key signing that session's refreshes, and published, until its last session ends.
  - The client key is shared by all sessions; the DPoP key belongs to one session. Keep them distinct (ADR-0047). The spec does not say whether an AS rejects a shared key.
- **DPoP proofs.** One fresh JWT per request. Header: `typ: dpop+jwt`, `alg: ES256`, `jwk` (public key). Claims: unique `jti`, `htm`, `htu` (URL without query or fragment), `iat`, `nonce`; on PDS requests also `ath` = base64url(SHA-256(access token)). PDS requests send `Authorization: DPoP <access token>`.
- **DPoP nonces.** Server nonces are mandatory and live at most 5 min. Track one per server (the AS and the PDS differ), take the newest from every `DPoP-Nonce` header, and reject a response to a DPoP request that has no `DPoP-Nonce` header.
  - AS (PAR, token, refresh): `400 {"error":"use_dpop_nonce"}` with a `DPoP-Nonce` header.
  - PDS: `401` with `WWW-Authenticate: DPoP … error="use_dpop_nonce"`, a JSON `{"error":"use_dpop_nonce"}` body and a `DPoP-Nonce` header.
  - Retry once with the new nonce, including on refresh.
- **Token response.** `access_token`, `token_type: "DPoP"`, `expires_in`, `refresh_token`, `scope` and `sub` (the account DID). `scope` is always returned; reject the session if it lacks `atproto`.
- **`sub` check.** When the flow starts from a handle or DID, check that the token's `sub` equals the expected DID, both after the code exchange and before every refresh. When it starts from a server URL, resolve `sub` to its PDS and check that the PDS's AS is the session's issuer.
- **Lifetimes.** Spec limits: access tokens under 30 min (≤15 min if not individually revocable). Confidential refresh tokens ≤180 days each, with no limit on the session. Public-client sessions and refresh tokens ≤2 weeks, so a confidential client is required for scheduling. The patterns guide says confidential sessions last up to 2 years.
  - bsky.social's actual values are undocumented, so store `expires_in`.
  - A 401 `invalid_token` from the PDS can also mean "expired": refresh before treating it as revoked.
- **Refresh tokens.** They are single-use and rotating, so concurrent refreshes need a lock. A crash after refresh therefore loses the session. Same risk class as X: the refresh lease (ADR-0009) must persist the new token before use. The effect of replaying a used refresh token is undocumented; assume it ends the session.
- **Posting.**
  - `uploadBlob` takes any `Content-Type`; send the real one, since the PDS may sniff it. Bluesky PDSes cap a blob at 52,428,800 bytes (50 MB); lexicon limits (`maxSize`, `accept`) are only checked at `createRecord`.
  - Uploaded blobs stay private, and unreferenced ones are garbage-collected ("minutes" per the lexicon; the spec recommends at least 1 h). Upload right before `createRecord`. The blob CID comes from the bytes, so re-uploading the same file returns the same ref.
  - `createRecord` accepts a client-chosen `rkey`. Posts use TID keys: 13 characters matching `^[234567abcdefghij][234567abcdefghijklmnopqrstuvwxyz]{12}$`, encoding 53 bits of µs timestamp and a 10-bit clock id.
  - Freezing the record (including `createdAt`) and the rkey before the public step gives `verify.mode` = `deterministic_id`. `getRecord` needs no auth, returns 200 when found and 400 `{"error":"RecordNotFound"}` when absent.
  - Not in the docs or lexicons, and unverified: a duplicate rkey returns 500 `InternalServerError`, so treat that response as ambiguous and never retry it as a fresh create; `putRecord` with an identical record is a 200 no-op.
  - Leave `validate` unset or true.
- **Replies** (B3, B4, B11), checked 2026-10-28. A reply record sets `reply: {root, parent}`, both `com.atproto.repo.strongRef` `{uri, cid}` and both required. `root` is the thread's first post; `parent` is the post being answered. `createRecord` always returns `uri` and `cid`; `getRecord` returns `uri` and `value`, with `cid` optional. The docs name no limit on thread length.
  - Kronaut keeps each item's `cid` as its anchor, sends every reply with `root` = the main post and `parent` = the previous item, keeps reply chains text-only, and caps them at 24 replies, Kronaut's own cap. A verified item without a `cid` in `getRecord` gives no anchor, so the next reply fails permanently instead of guessing.
- **Rate limits.**
  - Writes: 5,000 points/h and 35,000/day per account (create 3, update 2, delete 1).
  - All PDS requests: 3,000 per 5 min **per IP**, so every account of an install on the same PDS shares it. Responses carry `ratelimit-limit`, `-remaining`, `-reset` and `-policy` (`3000;w=300`); over the limit is 429.
  - `createSession` (30 per 5 min, 300/day) only applies to app passwords, which v1 doesn't use (ADR-0035).
- **Composer limits.**
  - Text ≤300 graphemes and ≤3,000 UTF-8 bytes. It may be empty when there is an embed. ≤3 `langs`; ≤8 `tags` of ≤64 graphemes.
  - `app.bsky.embed.images`: ≤4 images, `image/*`, ≤2,000,000 bytes each (the docs page still says 1,000,000). `alt` is required but may be empty. `aspectRatio` `{width, height}` (integers ≥1) is optional; omit it rather than guess. Strip EXIF: the docs leave that to the client.
  - `app.bsky.embed.gallery` is new: the schema allows 20 images, and clients should cap authoring at 10. Each image is ≤2,000,000 bytes and needs `alt` and `aspectRatio`.
  - Link-card thumbnails ≤1,000,000 bytes.
  - Video: mp4 ≤300 MB through the video service (`uploadVideo`, or the multipart `startUpload`/`uploadPart`/`finishUpload`), with a daily per-account quota from `getUploadLimits`.
- **Client-built content.** The client builds link cards (OG fetch + thumbnail blob) and facets.
  - A facet's `index` is `byteStart` (inclusive) and `byteEnd` (exclusive), counted in UTF-8 bytes of `text`.
  - Features: `mention {did}`, `link {uri}` (the full URL, even when the text shortens it), `tag {tag}` (without `#`, ≤64 graphemes).


Bluesky video facts checked 2026-10-27 (B3, B7, B18, B19).
- **Video service** (B18): `com.atproto.server.getServiceAuth {aud: did:web:<PDS host>, lxm: com.atproto.repo.uploadBlob, exp}`; `POST https://video.bsky.app/xrpc/app.bsky.video.uploadVideo?did&name` with the service token and the body; poll `app.bsky.video.getJobStatus` until `jobStatus.blob`; post with `app.bsky.embed.video {video, aspectRatio, alt?}`. An `already_exists` error still carries the blob. Bluesky-hosted accounts need a verified email.
- **Multipart** (B3, since 2026-08-12): `startUpload {sizeBytes, mimeType, durationMs?, width?, height?}` → `{jobId, partSizeBytes, partCount, expiresAt}`; idempotent `uploadPart` and `finishUpload`; errors `VideoTooLarge`, `VideoTooLong`, `BadAspectRatio`, `DailyLimitExceeded`, `TooManyOpenUploads`, `UploadForbidden`, `ServiceOverloaded`, with undocumented thresholds.
- **Job states:** `JOB_STATE_CREATED`, `ENCODING`, `ENCODED`, `SCANNING`, `SCANNED`, `UPLOADING`, `UPLOADED`, `COMPLETED`, `FAILED`; `failureCode` `validation_failure`, `encoding_failure`, `pds_upload_failure`, `pds_upload_unsupported_blob_size`, `generic_failure`.
- **Limits:** `video/mp4` only, ≤300,000,000 bytes (raised 2026-08-11); duration, resolution and codec limits undocumented. `getUploadLimits` returns the daily quota; an unauthenticated call is 401 (B19).
- **OAuth:** `authCreatePosts` grants the `app.bsky.video.*` methods with `inheritAud`, while the tutorial mints `lxm=com.atproto.repo.uploadBlob` for the PDS. Which `aud`/`lxm` the video service accepts from an OAuth session is undocumented and needs a live test.
- One embed per post: a video can't be combined with images. `alt` is optional; `captions` takes up to 20 VTT files.

**Mastodon**
- **Idempotency.** The `Idempotency-Key` header on `POST /api/v1/statuses` is kept for 1h: a repeat with the same key returns the original status (MA1). It needs a re-send to use, so the verifier never relies on it; `verify.mode` = `list_recent_match` (see Publishing below).
- **Per-instance values.** Limits come from each instance's `/api/v2/instance` (max_characters, max_media_attachments, characters_reserved_per_url, media sizes, description_limit). The app must be registered per instance.
- **Async media.** `POST /api/v2/media` returns 202. Poll `GET /api/v1/media/:id` (206 while processing, 200 when done).

Mastodon connect facts re-verified 2026-10-26 (MA4, MA5, MA6, MA2).
- **App registration** (MA6). `POST /api/v1/apps` is public and needs no token.
  - Params: `client_name`, `redirect_uris` (a string or an array; arrays from 4.3), `scopes` (space-separated, default `read`), `website`.
  - Returns `client_id`, `client_secret` and, from 4.4, `client_secret_expires_at`. From 4.3 apps are no longer removed automatically.
  - A missing or malformed parameter is 422 with `{"error": "Validation failed: …"}`.
- **Authorize** (MA4). `GET /oauth/authorize` with `response_type=code`, `client_id`, `redirect_uri`, `scope`, `state`. PKCE takes `code_challenge` + `code_challenge_method=S256` from 4.3; S256 is the only method.
- **Token** (MA4). `POST /oauth/token` with `grant_type=authorization_code`, `code`, `client_id`, `client_secret`, `redirect_uri`, plus `code_verifier` when PKCE was used.
  - Returns `access_token`, `token_type`, `scope`, `created_at`: no expiry and no refresh token.
  - `POST /oauth/revoke` takes `client_id`, `client_secret`, `token` as form data and needs no user token. 200 with `{}` when the app owns the token; 403 `unauthorized_client` for a token it doesn't own or a missing one. Repeating it still returns 200. Re-verified 2026-10-27 (MA4).
- **Account.** `GET /api/v1/accounts/verify_credentials` needs `read:accounts` and returns `id`, `username`, `acct`, `display_name`, `url`. Ids are local to the server.
- **Instance** (MA5). `GET /api/v2/instance`:
  - `configuration.statuses` (from 4.0): `max_characters` (example 500), `max_media_attachments` (4), `characters_reserved_per_url` (23).
  - `configuration.media_attachments`: `supported_mime_types`, `image_size_limit` (16,777,216 bytes), `image_matrix_limit` (33,177,600 px), `video_size_limit` (103,809,024 bytes), all from 4.0; `description_limit` (1,500) from 4.4, so it may be absent.
- **Rate limits** (MA2). 300 calls per 5 minutes per account and per IP; media uploads 30 per 30 minutes per account. Headers `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- **Scopes requested:** `read:accounts read:statuses write:statuses write:media`. `read:statuses` (added 2026-10-26) lets the verifier read the account's statuses; accounts connected before then lack it and get only public statuses, which is enough for a `public` post.

Mastodon publishing facts checked 2026-10-26 (MA1, MA3, MA7, MA8).
- **Media** (MA3). `POST /api/v2/media`, multipart `file` (required), `description`, `focus`; needs `write:media`. 200 when processed, 202 while processing (`url` null). `GET /api/v1/media/:id`: 206 processing, 200 done, 422 processing error, 404 not yours.
- **Statuses** (MA1). `POST /api/v1/statuses` with form params `status`, `media_ids[]`, `sensitive`, `spoiler_text`, `visibility`, `language`, `in_reply_to_id`. 401 for a bad token, 422 for validation errors; the response is a Status with `id`, `url`, `uri`.
- **Posting limits** (MA8). Default 500 characters; every link counts as 23 characters; a mention counts only its username part, not the domain. Up to 4 images of at most 16 MB in PNG, JPG, HEIF, WEBP or AVIF; the server's `supported_mime_types` is authoritative. GIF is out of scope (it becomes a video attachment).
  - **Unverified:** the docs don't say whether a character is a grapheme or a code point. Kronaut counts graphemes (`mastodon` counting strategy).
- **Recent statuses** (MA7). `GET /api/v1/accounts/:id/statuses`: public for public statuses, or a user token with `read:statuses`; `limit` default 20, max 40; `exclude_reblogs`. The sort order isn't stated; the id cursors imply newest first, which the verifier assumes. 401 only in whitelist mode or for a bad token, 404 for an unknown account.
- **Rate limits** (MA2). Media uploads 30 per 30 min per account; everything else 300 per 5 min.
- **Replies** (MA1), checked 2026-10-28. `in_reply_to_id` is the "ID of the status being replied to". MA1 doesn't say how visibility relates to the parent, whether replying to your own status is restricted, or what a missing parent returns; `Idempotency-Key` keys are kept for up to 1 hour.
  - Kronaut: each reply sets `in_reply_to_id` to the previous item's status id, uses the same `public` visibility as the main post and its own idempotency key per position, keeps reply chains text-only, and caps them at 24 replies, Kronaut's own cap.


Mastodon video facts checked 2026-10-27 and re-checked 2026-10-28 (MA3, MA5, MA8).
- `POST /api/v2/media {file, thumbnail, description, focus}`; video is always 202 with `url` null; poll `GET /api/v1/media/:id` (206, 200, 422).
- Per instance (MA5, from 4.0): `video_size_limit` (example 103,809,024 bytes), `video_frame_rate_limit` (example 120), `video_matrix_limit` (example 8,294,400 px). MA8: MP4, M4V, MOV, WebM up to 99 MB; the server transcodes to H.264 MP4 at up to 1,300 kbps and 120 fps. Duration limit undocumented. One video per post; mixing a video with images is undocumented.
- `description` (≤ `description_limit`) applies to video too; `thumbnail` sets a cover.
- Kronaut publishes one master MP4 as the `video` post type. Its limits come from the instance: `video_size_limit`, `video_frame_rate_limit` and `video_matrix_limit`, with the MA5 examples as fallbacks. The duration cap is the pipeline's 15 min. Compose checks all three limits; the server preflight checks size and pixels, because the frozen snapshot carries no frame rate. Kronaut sets no `thumbnail`.

**LinkedIn** (member posting through "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn", `api.linkedin.com/rest`, 202610)

Checked 2026-10-27 against L1–L5 and L8–L25. Scope: a member's personal profile through the two self-serve products, without Community Management or Marketing approval. "Not documented" means none of those pages say it.
- **Versioning** (L4, L8, L9).
  - Every `/rest/*` call needs `Linkedin-Version: YYYYMM`; "the latest version is not applied by default" (L4). Each monthly version is supported for at least a year, with security, privacy and bug-fix patches inside that window.
  - Active on 2026-10-27: 202511 and 202601–202610 (there was no 202512). 202511, the oldest, sunsets 2026-11-16; 202510 sunset 2026-10-15. **Kronaut pins 202610, which sunsets 2027-10-15** (`apiVersion.sunsetOn`).
  - A missing header gives `400 VERSION_MISSING`; a sunset version gives `426 NONEXISTENT_VERSION`.
  - `X-Restli-Protocol-Version: 2.0.0` is required on every Posts and Images call (L3, L10). The legacy `/v2/ugcPosts` and `/v2/assets` need it too, but no version header (L2).
  - **Contradiction:** L11 calls the version header `X-LinkedIn-Version`; every other page says `Linkedin-Version`.
- **Authorize** (L12, L25). `GET https://www.linkedin.com/oauth/v2/authorization` with `response_type=code`, `client_id`, `redirect_uri` and `scope` (required, "URL-encoded, space-delimited"; default scopes aren't allowed), plus `state` (optional on the web flow; Kronaut always sends it).
  - Scopes are all-or-nothing: the member can't pick individual ones. `enable_extended_login=true` turns on Google, Apple and passkey login outside desktop and Android web (L12, L20); Kronaut doesn't send it.
  - The redirect URI must match a registered Redirect URL, be absolute and HTTPS. Query parameters on a registered URL are ignored and `#` is invalid. A mismatch gives 401 "Redirect_uri doesn't match". Trailing-slash and case rules are not documented.
  - Denial: `redirect_uri?error=…&error_description=…&state=…`, with `error` `user_cancelled_login` or `user_cancelled_authorize`. Other values are not documented.
  - The code lives 30 minutes and "must be used immediately" (L12; L13 says only "very short lifespan"). Single use is not documented. A bad code gives `401 invalid_request` ("authorization code not found") or `400 invalid_redirect_uri`.
- **PKCE** (L13, L15). Documented only for native clients at `/oauth/native-pkce/authorization`, with loopback redirects only and per-app enablement through a LinkedIn contact. PKCE on the web flow is not documented, and the discovery document has no `code_challenge_methods_supported`. Kronaut uses the confidential web flow with `client_secret`.
- **Token exchange** (L12). `POST https://www.linkedin.com/oauth/v2/accessToken`, form-encoded: `grant_type=authorization_code`, `code`, `client_id`, `client_secret` and `redirect_uri` (the same value).
  - The response has `access_token` (about 500 characters; plan for 1000+), `expires_in` ("all access tokens are issued with a 60-day lifespan"; the sample is `5184000`) and `scope` (comma-separated). `refresh_token` and `refresh_token_expires_in` come only when programmatic refresh is enabled.
  - `id_token`: L14 says it is returned, but the L12 response table doesn't list it. Its lifetime is not documented. Kronaut doesn't use it.
- **OIDC discovery** (L14, L15). The live `https://www.linkedin.com/oauth/.well-known/openid-configuration` has `issuer` `https://www.linkedin.com/oauth`; **L14 documents `iss` as `https://www.linkedin.com`**, so validate against the live document. `subject_types_supported: ["pairwise"]`, RS256, JWKS at `https://www.linkedin.com/oauth/openid/jwks`, scopes `openid profile email`.
- **Scopes** (L2, L3, L10, L14, L16–L18). Self-serve: `profile` and `email` (OpenID Connect product) and `w_member_social` (Share on LinkedIn). `openid` is required for the ID token; L16's table omits it. **Kronaut requests `openid profile w_member_social`.**
  - `r_member_social` is restricted to approved users (L3, L10, L17). `r_liteprofile` and `r_basicprofile` are restricted too (L18).
- **First comment** (L2, L26), checked 2026-10-28. Comments go through `POST /rest/socialActions/{shareUrn|ugcPostUrn}/comments` with `actor`, `object` and `message.text`. The Comments API lists `w_member_social_feed` to "post, comment, and react" for a member, a Community Management permission that needs app review (L7). Share on LinkedIn's `w_member_social` is described only as "required to create a LinkedIn post" (L2).
  - Kronaut: no first comment on LinkedIn for now, since the self-serve products don't grant comment access. Revisit once a vetted Community Management app is available.
- **Token lifetime and refresh** (L1, L11–L13, L19).
  - Access tokens last 60 days. **Self-serve apps get no refresh tokens**: programmatic refresh is for approved MDP partners (L1, L12). Where it exists, the refresh token lives 365 days from first consent and refreshing doesn't extend it; L1's samples (`expires_in: 86400`, `refresh_token_expires_in: 525600`) contradict its own text.
  - Re-authorization before expiry is the documented "refresh" for self-serve apps: the consent screen is skipped while the member is logged in and the token is still valid. Whether the new token's 60 days restart is implied, not stated.
  - **Contradiction:** L12 says a member may hold several valid tokens for the same scope; L13 lists a later OAuth flow as a cause of invalidation. Both agree that a different scope invalidates all earlier tokens, so a re-auth must replace the stored token atomically.
  - Revocation shows as 401 "The token has been revoked", expiry as 401 "Expired access token" (L11); their `serviceErrorCode` values are not documented. **Downstream token-verification failures return 500**, not 401 (L11, L13). LinkedIn may revoke any token at any time (L1).
  - Introspection: `POST https://www.linkedin.com/oauth/v2/introspectToken` with `client_id`, `client_secret` and `token` returns `active`, `status` (`active|expired|revoked`), `expires_at`, `created_at`, `authorized_at` and `scope` (L19). Its rate limit is not documented. Kronaut doesn't call it yet.
- **Member identity** (L2, L14, L15, L18).
  - `GET https://api.linkedin.com/v2/userinfo` (Bearer) returns `sub`, `name`, `given_name`, `family_name`, `picture`, `locale` and the optional `email` and `email_verified`. Whether `picture` expires is not documented.
  - The author is a Person URN; L2 points to the OIDC page for it. No page says `urn:li:person:{sub}` verbatim, but it is the only route the docs offer. **Kronaut builds `urn:li:person:{sub}`.**
  - `sub` is pairwise: unique to one app, so each self-hosted app sees a different id for the same member.
  - No public profile URL or vanity name with these scopes (`vanityName` needs `r_basicprofile`). Kronaut stores no handle and no profile URL.
- **Which endpoint** (L2, L3, L17). Share on LinkedIn (last updated 2023-12-14) documents only the legacy `POST /v2/ugcPosts` and `/v2/assets?action=registerUpload`. The Posts API lists `w_member_social` for `POST /rest/posts` and says it "replaces the ugcPosts API", but every example uses an organization author. The legacy page says its deprecation applies to "partners with Marketing permissions only". No page confirms or forbids `/rest/posts` for a self-serve member app. **Kronaut uses `/rest/posts` and `/rest/images`**, which carry the yearly version expiry.
- **Create a post** (L3, L10, L22).
  - Required: `author`, `commentary`, `visibility` (`PUBLIC`, `CONNECTIONS`, `LOGGED_IN` or `CONTAINER`), `distribution` (`{feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: []}`) and `lifecycleState` (`PUBLISHED` is the only value accepted on create). `isReshareDisabledByAuthor` is optional, default false.
  - Success is **201** with the URN in the **`x-restli-id`** header, either `urn:li:share:…` or `urn:li:ugcPost:…`; don't assume the type.
  - `PUBLISH_REQUESTED` and `PUBLISH_FAILED`, with `lifecycleStateInfo.contentStatus`, can appear in responses. Whether that happens for member text or image posts is not documented, and a `w_member_social` app can't read the post to see it.
  - The only documented post URL is `https://www.linkedin.com/feed/update/urn:li:ugcPost:<id>/`; the same pattern for `urn:li:share:` is not documented. Kronaut uses `https://www.linkedin.com/feed/update/{urn}` for both.
  - `DELETE /rest/posts/{encoded urn}` is idempotent and returns 204.
- **Images** (L2, L10, L17, L21, L23).
  - Init: `POST /rest/images?action=initializeUpload` with `{"initializeUploadRequest":{"owner":"urn:li:person:{id}"}}` returns `value.uploadUrl` (on `www.linkedin.com/dms-uploads/…`), `value.uploadUrlExpiresAt` (epoch ms) and `value.image` (`urn:li:image:…`). For member owners "the caller must match the image owner". `SYNCHRONOUS_UPLOAD` isn't supported.
  - Upload: "Use a PUT method" with the OAuth token in `Authorization`; the sample answers 201 (L21). The image `Content-Type` is not documented. **Contradiction:** L2 says `POST` to the `uploadUrl`, but its sample is a PUT.
  - Status: `GET /rest/images/{urn}` gives `WAITING_UPLOAD`, `PROCESSING`, `AVAILABLE` or `PROCESSING_FAILED`, but L10 says `w_member_social`-only tokens can't make that GET (and, in the next note, that they can for legacy calls). Treat it as unavailable. If an image fails processing "the post won't be visible to members" (L21); that can't be ruled out before posting.
  - Limits: fewer than 36,152,320 pixels; JPG, GIF (≤250 frames) and PNG (L10, L21). **Contradiction:** L21 also says only JPEG and PNG. **Maximum file size: not documented**; L21 lists `413 REQUEST_ENTITY_TOO_LARGE` without a number. Kronaut allows JPEG and PNG up to 8 MB.
  - One image: `content.media: {id, altText}`. `altText` is at most 4,086 characters (120 recommended) (L10, L17); the post schema gives no length (L22).
  - Several images: `content.multiImage.images[]`, 2–20 `urn:li:image:` entries, organic only (L23). `w_member_social` is listed, but every sample is an organization. **Contradiction:** the L23 schema puts `altText` on `multiImage`, the sample on each image. Kronaut sends it on each image.
  - Expiry or garbage collection of unused images is not documented; only the upload URL expires.
- **Text** (L3, L5, L17).
  - Length: "maximum length of the text of a UGC Post is 3,000 characters" (L17, legacy). The Posts API states no number, only `400 FIELD_LENGTH_TOO_LONG` (L3), and the counting unit is not documented. **Kronaut uses 3,000 UTF-16 code units, counted on the raw text before escaping.**
  - The commentary is **little text**: `\ | { } @ [ ] ( ) < > # * _ ~` must be backslash-escaped "even if those characters are not used in one of the supported elements" (L5). Mentions are `@[Name](urn)`; a hashtag `#word` comes back as `{hashtag|\#|word}`. Kronaut escapes every reserved character, backslash first, so it sends no mentions or hashtag elements.
  - The legacy UGC text is plain with `attributes[]` offsets; escaping an apostrophe there gives `400 "Unrecognized character escape"` (L17), so the escaper is per endpoint.
  - "The Posts API does not support URL scraping for article post creation" (L3). Whether a bare URL in `commentary` gets a preview card is not documented.
- **Reading back** (L3, L10, L17). Not possible with `w_member_social` alone: find-by-author needs `r_member_social`, `w_member_social` is "write-only" for GETs, and the legacy GET-by-URN can return 401 "Member doesn't have author access". GET `/rest/posts/{urn}` isn't documented either way; treat it as unavailable. **An ambiguous create can't be verified, so Kronaut's `verify.mode` is `none` and it becomes `unconfirmed`.** The legacy duplicate error returns the existing URN, but probing with it would re-send a public write.
- **Errors** (L3, L9, L11, L17).
  - Envelope `{"message","serviceErrorCode","status"}`; the newer `code`, `errorDetailType` and `errorDetails` are documented only for ad endpoints (L9). The Posts table uses names such as `ACCESS_DENIED` and `UNPROCESSABLE_ENTITY`. Kronaut never stores `message`.
  - 401: empty, invalid, expired or revoked token. 403 `ACCESS_DENIED` (legacy: "Not enough permissions to access: POST {endpoint}"). 409 `CONFLICT` "A write conflict occurred. Retry the request."; on a create that is still ambiguous.
  - 422 duplicate is documented only on legacy UGC: "Content is a duplicate of {share or UGC URN}", an exact duplicate of a recent post, "Wait 10 minutes" (L17). The Posts API lists only a generic `422 UNPROCESSABLE_ENTITY`.
  - Kronaut: 401 is `auth_revoked` (the runtime can't see the stored expiry), 403 `permission_missing`, 400 `invalid_request`, 422 `duplicate` when the message says so and `unprocessable` otherwise, 429 `rate_limited` until the next 00:00 UTC, 413 on an upload `image_too_large`. On `create_post`, a timeout, any 5xx, any other status or a 2xx without `x-restli-id` is `ambiguous`; on uploads a 5xx, 409 or timeout is `transient`.
- **Rate limits** (L2, L11, L17, L24).
  - 429: "Resource level throttle limit for calls to this resource is reached" (L11); legacy "a share limit has been reached", the author's daily share limit (L17); or infrastructure protection (L24). `Retry-After` is not documented.
  - Daily limits reset at midnight UTC: member **150** and application **100,000** requests per day (L2). L24 says "Standard rate limits are not published", which contradicts L2; the real per-endpoint values show in the Developer Portal Analytics tab after the first call. An email alert goes out at 75% of the app quota only, 1–2 h late (L24).
  - **Kronaut: one `account` bucket `member_posts_day`, 150 per day, 1 per post.** It models only `POST /rest/posts`: LinkedIn throttles per resource (L11, L24). `initializeUpload` and the image `PUT` (2 calls per image) have their own limits, which are not documented. A 429 on any step still parks the account until 00:00 UTC.
- **Changelog 2025–2026** (L20). Nothing changes the Images API, the OIDC claims or token lifetimes. Relevant items: member post statistics need `r_member_postAnalytics` (2025-06, not self-serve); a 75% app-quota email (2025-09); Google and Apple sign-in with `enable_extended_login` from 2025-12-02 (2025-11). Page dates: Posts API 2026-05-13, Images API 2026-06-24, OAuth flow 2026-05-15, versioning 2026-10-14.
- **Out of scope:** article cards must be supplied by the client (L3).


LinkedIn video facts checked 2026-10-27 and re-checked 2026-10-28 (L3, L6, L22).
- `POST /rest/videos?action=initializeUpload {initializeUploadRequest: {owner, fileSizeBytes, uploadCaptions, uploadThumbnail}}` → `{video, uploadToken, uploadInstructions[{firstByte, lastByte, uploadUrl}]}`; `PUT` each 4 MiB part as `application/octet-stream` and keep its `etag`; `POST ?action=finalizeUpload {video, uploadToken, uploadedPartIds}`; post with `content: {media: {id: urn:li:video:…, title}}`.
- Status `GET /rest/videos/{urn}`: `WAITING_UPLOAD|PROCESSING|AVAILABLE|PROCESSING_FAILED`. Whether a `w_member_social`-only token may read it is undocumented. A member owner is allowed ("the caller needs to match the video owner"). Upload URLs expire together, typically 30 days after init; an expired URL gives 401. The `PUT` sample sends `Content-Type: application/octet-stream` and returns the part id in `etag`.
- **Limits:** MP4, 3 s–30 min, 75 KB–500 MB (the `fileSizeBytes` field says 5 GB). Codecs, aspect and frame rate undocumented.
- Errors: 400 `EXPIRED_UPLOAD_URL`, `MEDIA_ASSET_PROCESSING_FAILED`, `MEDIA_ASSET_WAITING_UPLOAD`, `UPDATING_ASSET_FAILED`. No video in `multiImage`.
- The post may reference a video that is still processing: `lifecycleState` can come back `PUBLISH_REQUESTED`, which is "published asynchronously once the processing has successfully completed", or `PUBLISH_FAILED` (L3, L22). `content.media.altText` covers "image or video" (L22); `title` is optional.
- Kronaut publishes one master MP4 as the `video` post type: init, 4 MiB parts, finalize, then a status read while it is `PROCESSING` (polled every 30 s for up to 30 min). If the status read is refused (401 or 403), it posts anyway and relies on `PUBLISH_REQUESTED`. Upload URLs are never stored; a crash before finalize starts a new upload. Captions, thumbnail and title aren't sent. The 75 KB minimum file size isn't checked.

**YouTube** (Data API v3)

YouTube section re-verified 2026-11-14 (Y1–Y13, G1, G2; G3 on 2026-11-15; Y8, Y13, Y14 and G4 on 2026-11-16).
- **Quota** (Y1, Y3).
  - `videos.insert` costs 1 call from its **own bucket of 100 calls/day per Cloud project**, shared by the whole install, so the bucket key is `app:`. Its cost fell from about 1,600 to about 100 units on 2025-12-04, and it got its own bucket on 2026-06-01.
  - Every other method shares the 10,000-unit bucket: `videos.list` and `channels.list` 1, `videos.update` and `videos.delete` 50. Everything resets at midnight Pacific.
  - More quota needs the compliance audit and quota extension form (Y11).
- **Unaudited projects** (Y2, Y3). Since 2026-11-02, videos from unverified projects are **no longer locked to private**. Before that, projects created after 2020-07-28 posted private-only until audited. An omitted `privacyStatus` defaults to `public`, though account settings may make it `private`.
- **Upload** (Y2, Y5).
  - `POST https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status` with the video resource as JSON, plus `X-Upload-Content-Length` and `X-Upload-Content-Type`. The response is 200 with the session URI in `Location`. Initiating creates no video.
  - Chunks are `PUT` to the session URI. Each is a multiple of 256 KiB, except the last. A non-final chunk gets 308 with a `Range: bytes=0-N` header. Completion is 201 (or 200) with the video resource, whose `id` is the video id.
  - **Status query:** an empty `PUT` with `Content-Range: bytes */TOTAL`. It returns the completion response if the upload finished, or 308 with the received `Range`; no `Range` means nothing arrived. Resume from `N+1` and never assume the last chunk landed. The session lifetime is undocumented ("finite"); 404 means it expired.
  - Retry 500, 502, 503 and 504 with backoff. Other 4xx are permanent.
- **Scopes** (Y2, Y6, Y10, G2). Insert takes `youtube.upload`, `youtube`, `youtube.force-ssl` or `youtubepartner`. `channels.list mine=true` needs a read scope, so Kronaut asks for `openid youtube.upload youtube.readonly` (`openid` only for the Google account id, G4; connect requires only the two YouTube scopes). `videos.update` and `videos.delete` need `youtube` or `youtube.force-ssl`. Sensitive-scope verification is needed only beyond the unverified-app user cap (number not documented).
- **Video resource** (Y4).
  - Title ≤100 **characters** and description ≤5,000 **bytes**; `<` and `>` are forbidden in both. Tags total ≤500 characters, commas included. `categoryId` is required on update; on insert it isn't documented as required.
  - `status`: `privacyStatus` `public | unlisted | private`; `publishAt` only while private and never published; `selfDeclaredMadeForKids`; `containsSyntheticMedia` (the realistic altered or synthetic content disclosure); `embeddable`, `license`, `publicStatsViewable`. `notifySubscribers` is a query parameter, default true.
  - The made-for-kids fields change only when the request sets them (Y3, 2026-10-15); otherwise the channel's default applies.
- **Shorts** (Y12). There's no API flag. A square or vertical video up to 3 minutes becomes a Short; 16:9 stays long-form.
- **After upload** (Y4). `status.uploadStatus` is `uploaded | processed | failed | rejected | deleted`, so a video can be `rejected` or `failed` after its id is returned.
  - `failureReason`: `codec`, `conversion`, `emptyFile`, `invalidFile`, `tooSmall`, `uploadAborted`.
  - `rejectionReason`: `claim`, `copyright`, `duplicate`, `inappropriate`, `legal`, `length`, `termsOfUse`, `trademark`, `uploaderAccountClosed`, `uploaderAccountSuspended`.
- **Errors** (Y2, Y7).
  - 400: `invalidTitle`, `invalidDescription`, `invalidTags`, `invalidCategoryId`, `mediaBodyRequired`, and `uploadLimitExceeded`, which is the channel's own daily upload limit, not API quota.
  - 401: `authorizationRequired`, and `youtubeSignupRequired` when the account has no channel.
  - 403: `forbidden`, `forbiddenPrivacySetting`, `insufficientPermissions`, and `quotaExceeded` (any method).
- **Channel** (Y6, Y13, re-verified 2026-11-16). `channels.list part=snippet mine=true` returns `id`, `snippet.title`, `snippet.customUrl` and `snippet.thumbnails`; with `part=snippet,statistics` (1 unit, shared bucket) also `statistics.subscriberCount`, a string rounded down to 3 significant figures, and `statistics.hiddenSubscriberCount`. How Brand Account channels are picked at consent isn't documented.
  - Kronaut reads `part=snippet,statistics` once a day per active channel, takes the item whose `id` is the channel's: followers are `subscriberCount` (NULL when hidden or not a digit string), and title, custom URL and channel URL refresh the stored profile.
- **Statistics** (Y4, Y9, Y3). `videos.list part=statistics` gives `viewCount`, `likeCount` and `commentCount`; `dislikeCount` goes only to the owner.
  - **`videos.batchGetStats`** (Y14, re-verified 2026-11-16; added 2026-06-03): `GET https://www.googleapis.com/youtube/v3/videos:batchGetStats?part=statistics&id=<comma list>` costs 1 unit from its **own 10,000-unit daily bucket**. Auth is optional for public videos and required for non-public ones; `youtube.readonly` is accepted. The response has `items[]` of `{id, statistics: {viewCount, likeCount, commentCount}}`, the counts as **strings** of digits, and `summary.failedVideoIds[]`. No maximum number of ids is documented.
  - Kronaut sends 50 ids a request with the channel's bearer token and maps `viewCount` → `views`, `likeCount` → `likes`, `commentCount` → `comments`; a count that isn't a digit string or is too large is NULL. An id in `failedVideoIds` or missing from `items` is `transient` (the attempt cap ends it). `quotaExceeded` stops the channel until midnight Pacific, like every other method.
- **OAuth** (G1, G2).
  - Authorize at `https://accounts.google.com/o/oauth2/v2/auth`, token at `https://oauth2.googleapis.com/token`, revoke with a POST to `https://oauth2.googleapis.com/revoke`.
  - A refresh token comes back only with `access_type=offline`, and again on later grants only with `prompt=consent`. It is reused, not rotated.
  - Each client keeps at most 100 refresh tokens per account, and the oldest is silently invalidated. A token unused for 6 months dies.
  - An External consent screen in **Testing** status issues refresh tokens that **expire after 7 days**, so a self-hoster sets it to "In production".
  - Revoking a token also revokes its grant for every client in the project.
  - **OpenID Connect** (G4, checked 2026-11-16): with the `openid` scope the token response carries an `id_token` whose `sub` is the Google account id: unique among all Google accounts, never reused or changed, at most 255 case-sensitive ASCII characters. The doc says the scope must begin with `openid` and add `profile`, `email` or both; Kronaut sends `openid` alone (it works in practice) and falls back to `openid profile` if Google ever rejects it. A token taken straight from the token endpoint over HTTPS with the client secret needs no signature check; Kronaut base64url-decodes the payload, and a missing or malformed `id_token` just means no subject.
  - Kronaut stores `sub` as the channel's `provider_subject_id` on every channel of that consent. Every connect issues a new refresh token, but one revoke kills the whole user–project grant, so the revoke job matches sibling channels on `sub` (ADR-0060).
  - **Time-based access** (G3, checked 2026-11-15): the consent screen may let the user grant access for a limited time. The refresh token then expires after that duration, and `refresh_token_expires_in` gives the time remaining.
  - **Errors** (G3): `invalid_grant` means the code or refresh token is invalid, expired or revoked. `invalid_client` means the client secret is incorrect, and `deleted_client` that the client was deleted (restorable within 30 days). The guide lists the last two under the consent errors; Kronaut maps them to `app_config` wherever they appear.
- **Developer Policies** (Y8).
  - III.A: link the YouTube Terms of Service and the Google Privacy Policy, and offer a way to revoke.
  - III.E.3: an uploader must show a clear public, unlisted or private choice, and may change a video's privacy only on the user's instruction.
  - III.C.3: nothing the user typed may be truncated, appended to or otherwise changed without explicit consent. The app may suggest values.
  - III.I.2: no uploads without the user's prior, specific and express consent.
  - III.E.4 (re-verified 2026-11-16): statistics may be kept if authorization is re-checked every 30 days (III.E.4.b); other stored Authorized Data is refreshed or deleted within 30 days (III.E.4.c). Delete a user's data within 7 days of a request (III.E.4.g).
  - III.D.2.3 (re-verified 2026-11-16): revoke the token at once on in-app revocation, and delete the Authorized Data within 7 days (within 30 when access is revoked from Google's security settings).
  - Kronaut's mapping (ADR-0060): the manifest's `dataRetention{disconnectedDays: 7, lapsedDays: 30}`. A channel disconnected for 7 days, or `needs_reauth` for 30, loses its credentials, name, handle, profile URL and metrics in the daily `credential_retention` task; the daily follower read of an active channel is the 30-day re-check and refreshes the profile. Video ids and permalinks stay as the user's publish record.

**Discord** (incoming webhooks, API v10)

Discord section verified 2026-11-16 (D1–D7; `discord.com/developers/docs` redirects to `docs.discord.com`).
- **Connect** (D1). Authorize at `https://discord.com/oauth2/authorize` with `response_type=code`, `client_id`, `scope`, `state` and `redirect_uri`. With scope `webhook.incoming` the user picks a server channel; `webhook.incoming` always shows the consent screen.
  - The token exchange is `POST https://discord.com/api/oauth2/token`, form-encoded only (JSON is refused), with `grant_type=authorization_code`, `code`, `redirect_uri` and the client id and secret as Basic auth or form fields.
  - The response has `access_token`, `refresh_token`, `expires_in` (example 604800), `scope` and `webhook {id, token, url, channel_id, guild_id, name, application_id, type, avatar}`. **Every completed flow creates a new webhook.**
  - Revoking a user token is `POST https://discord.com/api/oauth2/token/revoke` (form-encoded `token`, optional `token_type_hint`); it revokes every token of that authorization. PKCE and the cancel response are not documented.
  - Kronaut's mapping: scopes `webhook.incoming guilds`; the Discord channel id is the account id, so a reconnect of the same channel updates its card. Kronaut stores only the webhook id, token, server id and channel id; the user's access and refresh tokens are used once for the server name and never stored.
- **Server name** (D6). `GET /users/@me/guilds` with the user's bearer token and scope `guilds` returns partial guilds (`id`, `name`, `icon`, `banner`, `owner`, `permissions`, `features`); `limit` is 1–200, default 200, the most a non-bot user can join, so no paging is needed.
- **Execute** (D2). `POST /webhooks/{id}/{token}` takes no auth header; the token in the path is the credential. `?wait=true` returns the created message, otherwise 204.
  - Body: `content` ≤ 2,000 characters, `embeds` ≤ 10, `allowed_mentions`, `attachments`, `files[n]` with `payload_json` as multipart, and `flags` (only `SUPPRESS_EMBEDS`, `SUPPRESS_NOTIFICATIONS` and `IS_COMPONENTS_V2`). Forum and media channels need `thread_name` or `thread_id`.
  - Get, Edit and Delete Webhook Message exist. `DELETE /webhooks/{id}/{token}` deletes the webhook with no auth and returns 204.
  - `GET /webhooks/{id}/{token}/messages/{message.id}` (Get Webhook Message, no auth) returns a message that webhook sent.
- **Messages** (D4, D5). Base `https://discord.com/api`, version `/api/v10`; snowflakes are strings. Files are `files[n]` parts plus `attachments[{id, filename, description}]`, 20 MiB per file by default, 25 MiB per request. An attachment `description` (alt text) is ≤ 1,024 characters. `SUPPRESS_EMBEDS` = `1 << 2`, `SUPPRESS_NOTIFICATIONS` = `1 << 12`.
  - **Unverified:** whether the 2,000-character limit counts code points or UTF-16 units. Kronaut counts UTF-16 units (`utf16`), which never undercount code points.
- **Reactions** (D5). The message object has an optional `reactions` array; a reaction's `count` is the total uses of that emoji, super reactions included, split in `count_details {burst, normal}`.
  - Kronaut's mapping (both `discord` and `discord_bot`): the only metric is `reactions`, the sum of every `count`; no reactions array means 0, a count that isn't a non-negative safe integer makes it NULL. No follower count. **Live-test item:** whether REST message reads always carry `reactions`; the docs show it on the object and in the example and leave it out only of guild message search.
- **Rate limits** (D3). Headers `X-RateLimit-Limit`, `-Remaining`, `-Reset`, `-Reset-After`, `-Bucket`, and `X-RateLimit-Scope` on a 429, whose body has `retry_after` (seconds, with decimals) and `global`. Webhooks are a top-level resource with their own per-route limits. **After a 404 from a webhook, stop using it.** 10,000 invalid requests (401, 403 or 429) in 10 minutes earn a temporary IP ban.
- **Errors** (D7). The JSON body is `{code, message, errors?}`. `10003` Unknown channel, `10008` Unknown message, `10015` Unknown Webhook, `50001` Missing access, `50013` lacks permissions, `50027` Invalid Webhook Token, `40005` request entity too large, `50006` empty message, `220001` a forum channel needs `thread_name` or `thread_id`, `220003` webhooks create threads only in forum channels.
  - Kronaut's mapping: `10008` → permanent `not_found` (ends that message's analytics pulls), checked before the status; on a bot analytics read, `50001` / `50013` stop the channel for that run (they describe the channel, not the message) instead of ending each post's pulls; any other 404 or `10015` and 401 → `auth_revoked` (the channel must reconnect); 429 → `rate_limited` until `retry_after` (`global` → app, else account); 5xx → `transient`, ambiguous after the send; 413 or `40005` → `too_large`; `220001` → `forum_channel_unsupported`; other 4xx → permanent. There is no lookup for an ambiguous send, so `verify.mode` is `none` and it becomes `unconfirmed`.
- **Disconnect.** Kronaut deletes its webhook (`DELETE /webhooks/{id}/{token}`); 204 and 404 both count as done.

**Discord bot** (`discord_bot`, one instance bot, API v10)

Verified 2026-11-16 (D1, D3–D11).
- **Install** (D1). Asking for scopes beyond `bot` and `applications.commands`, or sending `response_type=code` with a redirect, continues a bot install into a full authorization code grant. The redirect then carries `code`, `state`, `guild_id` and `permissions`. **`guild_id` "should only be used as a hint as to the relationship between your bot and a guild".** The token exchange (same endpoint as above) also returns a `guild` object for the server the bot was added to. The person is offered only servers "in which they have proper permissions". `permissions` is the integer of the bot's requested permission bits.
  - Kronaut's mapping (ADR-0061): `response_type=code`, `scope=bot`, `permissions=248832`, `state`, `redirect_uri`. Only the exchange's `guild` names the server; the user's access and refresh tokens are discarded.
- **Bot auth** (D4). `Authorization: Bot <token>`. HTTP API clients must send a `User-Agent` of the form `DiscordBot ($url, $versionNumber)`; requests without a valid one may be blocked. Kronaut sends `DiscordBot (<KRONAUT_PUBLIC_URL>, 1)`.
- **Gateway** (D1, D4, D5, D11). Nothing on these pages says a bot must connect to the Gateway before it can send through the HTTP API; D11 says "HTTP API restrictions are independent of Gateway restrictions". **Unverified, live-test item:** whether a bot that never identified can create messages.
- **Bot user** (D6). `GET /users/@me` "returns the user object of the requester's account" (`id`, `username`, `bot`). The page documents only OAuth2 scopes for it, not bot tokens. **Unverified, live-test item**, though bot tokens act as the bot user on most routes (D1: bots "have full access to most API routes without using bearer tokens").
- **Channels** (D8, D9). `GET /guilds/{guild.id}/channels` returns the server's channels without threads. **From 2026-11-16 it omits every channel the bot can't view**; categories stay visible if a child is. `position` sorts channels, ties by id. Types: `GUILD_TEXT` 0, `GUILD_ANNOUNCEMENT` 5 (bots can post there with the right permissions); a category has at most 50 channels.
  - Kronaut's mapping: types 0 and 5 only, ordered by `position` then id, offered in Kronaut's picker (ADR-0062). `providerAccountId` is the channel id, `displayName` `#<name>`, `handle` the server name.
- **Create Message** (D5). `POST /channels/{channel.id}/messages` needs `SEND_MESSAGES` in a guild channel; content ≤ 2,000 characters, request ≤ 25 MiB; same files and `payload_json` as the webhook. `nonce` (integer or string, ≤ 25 characters) with `enforce_nonce: true` is checked "for uniqueness in the past few minutes": a message from the same author with that nonce is returned instead of a new one.
  - Kronaut's mapping: the nonce is the first 25 characters of base64url(SHA-256(destination id)), so a resend of the same destination within minutes returns the first message. Ambiguous sends are still never retried automatically.
- **Read one** (D5). `GET /channels/{channel.id}/messages/{message.id}` (Get Channel Message) needs `VIEW_CHANNEL` and `READ_MESSAGE_HISTORY`, both in the bot's install permissions. Kronaut reads reactions with it, mapped as for the webhook.
- **Read back** (D5). `GET /channels/{channel.id}/messages` takes `limit` 1–100 (default 50) and one of `around`, `before` or `after`. It needs `VIEW_CHANNEL`; without `READ_MESSAGE_HISTORY` it returns no messages. The message object has an optional `nonce`, "used for validating a message was sent".
  - Kronaut's mapping: `verify.mode` `list_recent_match`, window 1 h, as for Mastodon. It reads the last 50 messages and matches only the bot's author id plus our nonce, sent after the send. The same text proves nothing, because one bot posts for every destination in a channel, so a message without our nonce is never claimed. No match is inconclusive, which ends in `unconfirmed`; whether the REST message list echoes `nonce` back is a live-test item.
- **Permissions** (D10). `VIEW_CHANNEL` 1 << 10, `SEND_MESSAGES` 1 << 11, `MANAGE_MESSAGES` 1 << 13, `EMBED_LINKS` 1 << 14, `ATTACH_FILES` 1 << 15, `READ_MESSAGE_HISTORY` 1 << 16, `MENTION_EVERYONE` 1 << 17. Channel overwrites apply after role permissions, so a channel can deny what the bot's role grants.
- **Rate limits** (D3). Bots get up to 50 requests per second globally per token, plus per-route buckets (`X-RateLimit-Bucket`). 10,000 responses with 401, 403 or 429 in 10 minutes earn a temporary IP ban.
- **Errors** (D7). `10003` Unknown channel, `50001` Missing access, `50013` "You lack permissions to perform that action". 401: "The `Authorization` header was missing or invalid".
  - Kronaut's mapping: `50013` → permanent `missing_permissions`, `50001` → permanent `missing_access` (both say which permissions the bot needs in that channel); 404 or `10003` → `auth_revoked` (the channel is gone, reconnect); 401 → `app_config` `bot_token_invalid` (one token for every channel, so an app incident); a global 429 → `rate_limited` with scope `app`; the rest as for the webhook.
- **Disconnect.** There's no revoke: the bot stays in the server until its admins remove it.

**Telegram** (Bot API, `api.telegram.org`, provider id `telegram`)

Telegram section checked 2026-12-01 against core.telegram.org (TG1–TG4); the Bot API page names version 10.5, 2026-11-22. Parts of TG1 couldn't be read in full; facts marked **not stated** weren't found in what was read.
- **Bot and token** (TG1 "Authorizing your bot", TG2). A bot is created with @BotFather, which issues "a unique authentication token", shaped like `123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11`. Every call is `https://api.telegram.org/bot<token>/METHOD_NAME`, HTTPS and UTF-8 only; parameters go as query, form, JSON (not with file uploads) or multipart. Methods are case-insensitive. No `User-Agent` rule and no request timeout are stated.
  - Kronaut's mapping (ADR-0075): each workspace registers its own bot as a workspace app; the token sits in the URL path, so it must never reach a log, an error message or an audit row.
- **Bot identity** (TG1 "getMe"). `getMe` takes no parameters and since 10.5 returns `BotFullInfo` (`id`, `username`, `can_join_groups`), split from `User`.
- **Target chat** (TG1 "getChat", "Chat", "ChatFullInfo"). `chat_id` is "Integer or String": a numeric id or `@username` of a channel. `getChat` returns `ChatFullInfo` with `id`, `type` (`private`, `group`, `supergroup`, `channel`), optional `title`, `username`, `photo` and `has_protected_content`. Chat ids can have up to 52 significant bits, so a signed 64-bit integer or a double holds them. How the numeric id relates to the `-100…` form people see is **not stated**.
- **Rights** (TG1 "ChatAdministratorRights", "getChatMember"). Posting in a channel is the administrator right `can_post_messages` ("post messages in the channel, approve suggested posts, or access channel statistics; for channels only"). `getChatMember(chat_id, user_id)` returns the member; it "is only guaranteed to work for other users if the bot is an administrator in the chat". That a bot must be admin to post is **not stated** in words; the right is what applies.
- **Text** (TG1 "sendMessage", "Formatting options", "MessageEntity"). `text` is "1-4096 characters after entities parsing"; captions are "0-1024 characters after entities parsing". Formatting is `parse_mode` (`MarkdownV2`, `HTML`, legacy `Markdown`) or an `entities` list instead. Entity `offset` and `length` are "in UTF-16 code units"; the unit of the 4096/1024 limits is **not stated**.
  - Kronaut's mapping: `utf16` counting (never under-counts code points). Text goes as plain `text` without `entities` until the ProseMirror schema has marks; then formatting is sent as `entities`, never as HTML or Markdown (`parse_mode`), ADR-0076.
- **Send options** (TG1 "sendMessage"). `link_preview_options` (`is_disabled`, `url`, `prefer_small_media`, `prefer_large_media`, `show_above_text`), `disable_notification` ("no sound"), `protect_content` (no forwarding or saving). The answer is the sent `Message` with `message_id` ("unique … inside this chat"), `chat` and `date` (Unix time). No idempotency key exists for sends.
  - Kronaut's mapping: `verify.mode` `none`. A bot can't read a channel's history through the Bot API, so a lost answer can't be checked and ends `unconfirmed`; it is never auto-retried.
- **Media** (TG1 "Sending files", "sendPhoto", "sendVideo", "sendMediaGroup").
  - Three ways to send a file: a `file_id` ("no limits"), an HTTP URL ("5 MB max size for photos and 20 MB max for other types of content"; the file "must have the correct MIME type"), or a multipart upload ("10 MB max size for photos, 50 MB for other files").
  - Photos: at most 10 MB, width plus height at most 10000, ratio at most 20. Videos: "up to 50 MB".
  - Albums (`sendMediaGroup`): "must include 2-10 items" of photos, live photos, videos, documents or audio; "Documents and audio files can only be grouped in an album with messages of the same type". Captions are per item; which item shows the album caption is **not stated**. The answer is an array of `Message`.
  - Kronaut's mapping: multipart upload through egress (the URL limits are lower); videos over 50 MB are blocked in the composer.
    - Post type `media`: 1 photo → `sendPhoto`, 1 video (the MP4 master) → `sendVideo`, 2–10 → `sendMediaGroup` with `attach://file<n>` parts. The post text is the `caption` (≤ 1024 `utf16`), on item 1 only in an album. Photos are JPEG or PNG; sides and ratio are checked again before the send.
    - All files of one send stay ≤ 50 MB together, because they go in one request (the Bot API has no chunked upload).
    - A media send gets a size-based egress deadline instead of the 30 s default: 30 s + body bytes ÷ 125 000 B/s (1 Mbit/s) + 30 s processing headroom, so 460 s for 50 MB; egress caps any per-request deadline at 10 minutes. A timeout on it is still `ambiguous`.
    - No alt-text or AI-label field is listed, so none is sent.
    - **Live-test items:** an album that mixes photos and videos (implied by the docs, not stated); which item shows the album caption; WebP as a photo.
- **Links** (TG3 "Message links"). Public: `https://t.me/<username>/<id>`. Private: `https://t.me/c/<channel>/<id>`, where `channel` is the MTProto channel id; its relation to the Bot API chat id is **not stated** (TG3 points to a conversion page not yet read).
  - Kronaut's mapping: a post URL only for channels with a `username`; private channels publish without a URL until the live test settles the id form.
- **Limits** (TG2 "My bot is hitting limits"). "In a single chat, avoid sending more than one message per second"; "In a group, bots are not be able to send more than 20 messages per minute"; about 30 messages per second per bot overall (paid broadcasts raise it). Limits for channels specifically are **not stated**. Flood control answers with `parameters.retry_after`, the seconds to wait (TG1 "ResponseParameters").
- **Errors** (TG1 "Making requests"). `{ok: false, description, error_code, parameters?}`; `error_code` "contents are subject to change in the future". The Bot API lists no codes; MTProto's page (TG4) gives 400 "The query contains errors", 403 "Privacy violation", 420 flood. `parameters.migrate_to_chat_id` names the supergroup a group moved to.
  - Kronaut's mapping: 401 or 404 → `app_config` `bot_token_invalid` on the workspace app (the token was revoked, deleted or is wrong; one token serves all its channels; the 404 is observed behaviour, not documented); 403 → `auth_revoked` (the bot was removed or lost the right); 400 with "chat not found" → `auth_revoked`; 429 → `rate_limited` with `retry_after`; other 400 → permanent; 5xx and network errors before the request was sent → transient. **Live-test item:** the codes and descriptions Telegram returns for a removed bot, a revoked or deleted token (401 or 404) and a missing right.
- **Edit and delete** (TG1 "deleteMessage", "editMessageText"). A message "can only be deleted if it was sent less than 48 hours ago"; the edit window for channel posts is **not stated**. Kronaut doesn't edit or delete.
- **Analytics.** No Bot API method returns views or statistics for channel posts, and `Message` has no `views` field (TG1). `capabilities.analytics` is `false`.

**TikTok**

TikTok section re-checked 2026-12-06 against K1–K10 (pages updated 25–30 Nov 2026). The audit application page answered 401 and is unread, so the audit bullet below is from the November 2026 check. Bullets without a K tag are from that check too. Kronaut's consent rules are ADR-0087.
- **Unaudited clients** (K1, K2). All posts are `SELF_ONLY`, at most 5 users may post per 24 h, and each posting account must be private (`unaudited_client_can_only_post_to_private_accounts`). Each creator can post "typically around 15" times a day, shared across all clients.
- **Login** (K3, K8–K10). Authorize at `https://www.tiktok.com/v2/auth/authorize/` (`client_key`, comma-separated `scope`, `response_type=code`, `redirect_uri`, `state`). Exchange the code with `POST https://open.tiktokapis.com/v2/oauth/token/`, form-encoded, with `client_secret`, server side only. PKCE is required only for mobile and desktop apps; for web it is unstated. Redirect URIs must be https, static, under 512 characters, at most 10. Scopes: `user.info.basic` (default) and `video.publish`.
  - Access token: the text says 2 h, but the sample says `expires_in` 86400. Kronaut trusts `expires_in`.
  - Refresh token: 180 days. Every refresh returns a new one and invalidates the old one at once (rotating).
  - Revoke: `POST https://open.tiktokapis.com/v2/oauth/revoke/` with `client_key`, `client_secret`, `token`.
  - OAuth errors are `{error, error_description, log_id}`.
- **creator_info** (K7). `POST /v2/post/publish/creator_info/query/` (`video.publish`), 20/min per user token. It returns `creator_nickname`, `creator_username`, `creator_avatar_url` (2 h TTL), `privacy_level_options`, `comment_disabled`, `duet_disabled`, `stitch_disabled` and `max_video_post_duration_sec`.
  - A public account gets `PUBLIC_TO_EVERYONE`, `MUTUAL_FOLLOW_FRIENDS`, `SELF_ONLY`. A private account gets `FOLLOWER_OF_CREATOR`, `MUTUAL_FOLLOW_FRIENDS`, `SELF_ONLY`.
- **Video init** (K2, K4). `POST /v2/post/publish/video/init/`, 6/min per user token.
  - `post_info`: `privacy_level` (required, one of the creator's options), `title` (≤ 2,200 UTF-16 units), `disable_comment`, `disable_duet`, `disable_stitch`, `video_cover_timestamp_ms`, `brand_content_toggle`, `brand_organic_toggle`, `is_aigc`.
  - `source_info`: `FILE_UPLOAD` (`video_size`, `chunk_size`, `total_chunk_count` = floor(size / chunk)) gives an `upload_url` valid 1 h. Upload with PUT and `Content-Range`, in order. The answer is 206 per chunk and 201 when complete; 403 means the URL expired, 416 a wrong range, and a 5xx is retried. Chunks are 5–64 MB and the last may be up to 128 MB. A file under 5 MB is one chunk.
- **Photo init** (K6). `POST /v2/post/publish/content/init/`, `media_type` `PHOTO`, `post_mode` `DIRECT_POST`, `PULL_FROM_URL` only, `photo_cover_index` required. `title` ≤ 90 and `description` ≤ 4,000 UTF-16 units. There are no duet or stitch fields.
- **Status** (K5). `POST /v2/post/publish/status/fetch/`, 30/min. The status is one of `PROCESSING_UPLOAD`, `PROCESSING_DOWNLOAD`, `SEND_TO_USER_INBOX`, `PUBLISH_COMPLETE` or `FAILED`.
  - `fail_reason` values: `file_format_check_failed`, `duration_check_failed`, `frame_rate_check_failed`, `picture_size_check_failed`, `internal` (retryable), `video_pull_failed`, `photo_pull_failed`, `publish_cancelled`, `auth_removed`, `spam_risk_too_many_posts`, `spam_risk_user_banned_from_posting`, `spam_risk_text`, `spam_risk`.
  - The docs give no URL format for a post link built from `publicaly_available_post_id`.
- **URL ownership** (K4). `PULL_FROM_URL` needs a domain verified by a DNS signature, or a URL prefix, added to the app in the developer portal. Otherwise the answer is 403 `url_ownership_unverified`. The URL must be https with no redirect, and the download times out after 1 h.
- **Error codes** (K2). The error is in `error.code` (`ok` on success): 400 `invalid_param`; 401 `access_token_invalid`, `scope_not_authorized`; 403 `spam_risk_too_many_posts`, `spam_risk_user_banned_from_posting`, `reached_active_user_cap`, `unaudited_client_can_only_post_to_private_accounts`, `url_ownership_unverified`, `privacy_level_option_mismatch`; 429 `rate_limit_exceeded`; 5xx `internal_error`.

- **Mandatory UX.** The upload page must:
  - show the creator's nickname, read live from `creator_info`;
  - offer privacy as a **manual choice with no default**, limited to `privacy_level_options`;
  - leave the comment, duet and stitch toggles **unchecked by default**, greyed out where disabled;
  - show a preview;
  - show the music-usage consent text;
  - support commercial-disclosure toggles, where branded content cannot be private.

  Content must be sent only after the user's express consent. Kronaut reads this as ruling out a "schedule now, decide privacy later" flow; that is Kronaut's reading, not TikTok's wording. The guidelines don't mention scheduling itself; Kronaut has the person choose when scheduling or approving (ADR-0087).
- **Audit policy.** "A utility tool to help upload contents to the account(s) you or your team manages" is **not acceptable**, and neither is copying content from other platforms. Also, `client_secret` must not be embedded in open source.
- **Rate limits.** Init 6/min, status fetch 30/min per token.
- **Video.** MP4/WebM/MOV, 23–60fps, 360–4096px, ≤4GB, ≤10 min sent (the user's cap may be lower).
  - Chunks 5–64MB, ≤1,000, sequential.
- **Photos.** Up to 35 per post, JPEG/WebP ≤1080p/20MB, through PULL_FROM_URL only.
- **PULL_FROM_URL.** Requires a **verified domain or URL prefix**, https with no redirects. The guidelines say servers should not use FILE_UPLOAD for files they already host. `FILE_UPLOAD` still works without a verified domain, which a self-hoster may not have.
- **Status.** `PUBLISH_COMPLETE` and `FAILED` carry a `fail_reason`. `publicaly_available_post_id` appears only for **public posts that passed moderation**, so SELF_ONLY posts never get a post id.
- **Error codes.** `spam_risk_too_many_posts` maps to `rate_limited` (daily). `reached_active_user_cap` and `unaudited_client...` map to `app_config`. `privacy_level_option_mismatch` is permanent.

**X** (API v2, `api.x.com`, provider id `x_com`)

X section verified 2026-11-23 against docs.x.com (X1–X15); video re-checked 2026-11-25 (X3–X5, X7, X11, X16–X20); analytics checked 2026-11-26 (X1, X3, X9, X13, X14, X21–X23).
- **Pricing** (X1). Pay per use from the app's credit balance: "Post: Create" $0.015 per request, "Post: Create (with URL)" $0.200. "API requests will be blocked until you add credits to cover the negative balance"; no status code or body is documented.
  - Kronaut's mapping: manifest `cost` `per_post`, 15,000 µUSD, 200,000 µUSD with a link, `asOf` 2026-11-23. The composer prices each chain item as one post, at the link price when `extractXUrls()` finds a URL. **Assumption:** credits at zero or below answer HTTP 402, or a 403 whose body mentions credits; both map to permanent `credits_depleted`, which fails that post with a message to buy credits and send it again. It never flags the app: nothing reactivates a misconfigured app, so an app incident would outlast the top-up.
- **Login** (X2, X8). OAuth 2.0 Authorization Code with PKCE. Authorize at `https://x.com/i/oauth2/authorize` (the guide's host); token `POST https://api.x.com/2/oauth2/token`, form-encoded. A confidential client authenticates with `Authorization: Basic base64(client_id:client_secret)` and needs no `client_id` in the body (X8). The access token lasts 2 h; a refresh token comes only with `offline.access`, and `grant_type=refresh_token` gets a new access token (X2). Refresh-token lifetime and rotation aren't documented.
  - Kronaut's mapping: scopes `tweet.read tweet.write users.read media.write offline.access`, PKCE S256; a missing scope fails the connect (`scope_missing`). The refresh is treated as `rotating`: Kronaut stores whichever `refresh_token` comes back and keeps the old one when none does (an assumption). a token request answered with `error` `invalid_client` or `unauthorized_client` → `app_config` `client_invalid`, any other 401 stays on the account; 402, or a 403 mentioning credits → permanent `credits_depleted`; 400 on refresh → `auth_revoked`. Disconnect revokes both tokens even when the first revoke fails (an assumption: the token errors aren't documented).
- **Revoke** (X8). `POST https://api.x.com/2/oauth2/revoke`, form `token` (access or refresh token), Basic auth for a confidential client. Kronaut revokes the refresh token, then the access token, on disconnect.
- **Account** (X9). `GET /2/users/me` (`users.read`, `tweet.read`) returns `data.id`, `name` and `username`; the schema gives no username pattern.
  - Kronaut's mapping: one X account is one channel; `providerAccountId` and `subjectId` are the user id, `handle` the username, `displayName` the name or else the username, `profileUrl` `https://x.com/<username>`.
- **Character counting** (X6, X15). Limit 280 (more only with X Premium, out of scope), NFC. X6 gives the categories (Latin, punctuation and common symbols 1; emoji, CJK and other Unicode 2; every URL 23 via `t.co`; ZWJ sequences and skin tones count once as an emoji) and defers the ranges to the twitter-text configuration (X15): `scale` 100, `defaultWeight` 200, weight 100 for U+0000–U+10FF, U+2000–U+200D, U+2010–U+201F and U+2032–U+2037, `transformedURLLength` 23, `maxWeightedTweetLength` 280.
  - Kronaut's mapping: its own counter (`packages/compose/src/count-x.ts`, no twitter-text dependency) applies those numbers. An emoji is a grapheme cluster with a regional indicator, a keycap, an emoji presentation selector or ZWJ next to a pictograph, or a pictograph outside the weight-1 ranges; it counts 2 once. A URL is an `http(s)://` or `www.` token, or a bare `label.tld` whose TLD is in the bundled IANA list; a bare `label.cc` (one label plus a two-letter country code other than `co` and `tv`) counts only with a path (`example.de/a`), so file names like `utils.py` stay text while `news.bbc.co.uk` counts (an assumption, a live-test item); a scheme URL counts only with a known TLD, so `http://localhost` stays text; CJK letters are never part of a URL and don't block one (`看看example.com`) (`packages/compose/src/tlds.ts`, version 2026112201, regenerated with `curl -fsS https://data.iana.org/TLD/tlds-alpha-by-domain.txt | pnpm tlds:update`); trailing punctuation and unbalanced brackets stay outside it, an e-mail address isn't one. Auto-populated reply mentions don't apply: Kronaut sends replies without them.
- **Media** (X5, X10, X11). Up to 4 photos, 1 animated GIF or 1 video per post; images ≤ 5 MB (GIF ≤ 15 MB); JPG, PNG, GIF, WEBP (X5). One-shot `POST /2/media/upload` (`media.write`) takes JSON (base64 `media`) or multipart (raw bytes) with `media` and `media_category` (`tweet_image`, …), optional `additional_owners`, nothing else; the response is `data.id` (no `media_id`), `media_key` and `expires_after_secs` (X10). Alt text: `POST /2/media/metadata` (`media.write`) `{id, metadata: {alt_text: {text}}}`, text ≤ 1,000 characters (X11).
  - Kronaut's mapping: post type `post`, text and/or 0–4 JPEG, PNG or WebP images up to 5 MB, or one video (below), alt text up to 1,000; no GIF, poll or quote post (quote posts need an Enterprise plan, X7); no first comment. Steps `upload_media` (`private`: multipart upload, then the alt text when there is one, checkpointing each media id) and `create_post` (`public`). A media id whose `expires_after_secs` ends within 5 min is uploaded again.
- **Video** (X4, X5, X7, X16–X20; checked 2026-11-25).
  - Chunked upload, `media.write` (X4, X16–X19). `POST /2/media/upload/initialize`, JSON `{media_type, total_bytes, media_category}` (`media_category` one of `tweet_image`, `tweet_gif`, `tweet_video`, `amplify_video`, `dm_*`, `subtitles`; `media_type` includes `video/mp4`, `video/webm`, `video/mp2t`, `video/quicktime`; `total_bytes` ≤ 17,179,869,184) → `data.id`, `media_key`, `expires_after_secs` (X16). `POST /2/media/upload/{id}/append`, multipart `segment_index` (0–9,999, from 0) and `media` (raw bytes; base64 in a JSON body); "Keep each segment at or below 5 MB (the server maximum is 8 MB)" (X4, X17). `POST /2/media/upload/{id}/finalize`, no body → `data.id`, `expires_after_secs`, `size`, optional `processing_info` (X18). `GET /2/media/upload?command=STATUS&media_id=<id>` (`command` optional, always `STATUS`) → `data.processing_info` (X19). `processing_info` has `state` (`pending`, `in_progress`, `succeeded`, `failed`, given as description text, not an enum), `check_after_secs` and `progress_percent`; media "can go on a Post only when its state is succeeded", and a finalize result without `processing_info` is "ready to use" (X18). The old `command=INIT/APPEND/FINALIZE` on `POST /2/media/upload` must not be used (X4).
  - Limits (X4, X5, X20). `tweet_video`: 0.5 s–20 min and ≤ 8 GB by default, 125 min / 16 GB for X Premium or verified users (the posting user's status, not the developer plan); `tweet_gif` ≤ 15 MB. H.264 High Profile recommended, YUV 4:2:0 only, AAC LC (not HE-AAC) mono or stereo, ≤ 60 fps, aspect 1:3–3:1, pixel aspect 1:1, progressive, no open GOP; resolution "must be between 32x32 and 1280x1024", while "subscribed users can upload 1080p"; no container is named (X5). "A Post may include up to 4 photos, 1 animated GIF, or 1 video", and a GIF or video can't be combined with other media (X5, X7, X20), although the `media_ids` schema allows up to 20 (X7). A successful upload doesn't guarantee the media can be attached: duration and size are checked again at `POST /2/tweets`, and a too-long video gets 403 "This user is not allowed to post a video longer than N minutes" (X5, X7, X20).
  - Rate limits (X3): initialize, append and finalize 1,875 per 15 min per user and 180,000 per 24 h per app; status `GET /2/media/upload` 1,000 per 15 min per user, 100,000 per 24 h per app.
  - Not documented: whether alt text (`POST /2/media/metadata`, X11) applies to videos, or when to call it relative to processing; whether a status response without `processing_info` means ready; whether `processing_info` carries an error on `failed`; the unit of "MB" and "GB".
  - Kronaut's mapping: one MP4 per post (Kronaut's own transcoded master is H.264 High, 4:2:0, AAC LC, ≤ 60 fps), 0.5 s–20 min, aspect 1:3–3:1, ≤ 60 fps, ≤ 8,000,000,000 bytes (the media library caps videos lower), never with images; no Premium lengths and no resolution check (the master can be 1920 px wide; a live-test item). Several videos are permanent `too_many_videos`, a video with images `media_mixed`. Inside the `upload_media` step (`private`): initialize with `media_category` `tweet_video`, append 4 MiB segments in order, finalize; nothing is checkpointed until finalize, so an interrupted upload starts over with a new id. The state is matched after trimming, lowercasing and turning spaces and hyphens into `_` (it isn't an enum). `pending` or `in_progress` checkpoints the media id with `processing: true` and returns pending after `check_after_secs` (clamped to 5–60 s; 10 s without it); the next run reads the status. `succeeded`, or no `processing_info` on the finalize response (X18), → ready; no `processing_info` on a status response → poll again after 10 s; `failed` → permanent `video_processing_failed`; any other state → transient `media_state_unknown`. The post type's `async` gives up after 30 min (`async_give_up`). The upload expiry is finalize's `expires_after_secs`, else initialize's; an upload that expires while processing is uploaded again. Alt text goes through `POST /2/media/metadata` once the video is ready, best effort: any 4xx except 401, 429 and an out-of-credits 402/403 is logged and the post goes without it; those three map as usual (images still fail on a 4xx). `create_post` runs only on media confirmed ready. Timeouts and 5xx on any upload call stay transient: nothing is public yet. GIF stays out: the media library accepts only JPEG, PNG and WebP images. **Live-test items:** alt text on video; whether the 1920 px master is accepted without Premium; what a status response looks like once processing is done.
- **Create** (X7). `POST /2/tweets` (`tweet.read`, `tweet.write`, `users.read`): `text` (required unless media), `media.media_ids` (in order), `reply.in_reply_to_tweet_id`; `201` with `data.id` and `data.text`.
  - Kronaut's mapping: the text goes NFC-normalized; a chain item (ADR-0055 `thread`) is a text-only reply to the previous item's id, up to 24 replies. The permalink is `https://x.com/<handle>/status/<id>`.
- **Read back** (X12, X13, X14). `GET /2/users/{id}/tweets` (`tweet.read`, `users.read`): `max_results` 5–100, `exclude` `replies`/`retweets`, response `data[]` and `meta`; ids match `^[0-9]{1,19}$` (X12). The reference names the field parameter `post.fields` and the reply field `referenced_posts`, while the fields guide (X13) uses `tweet.fields` and `referenced_tweets`. `entities.urls[]` carries `url` (the `t.co` link), `expanded_url`, `display_url`, `media_key`, `start` and `end` (X12, X14); the index unit isn't documented.
  - Kronaut's mapping: `verify.mode` `list_recent_match`, window 1 h. It reads the 10 newest posts with `tweet.fields=created_at,text,entities,referenced_tweets`, accepts either reference field name, and rebuilds each text by replacing every `entities.urls[].url` with its `expanded_url` and dropping the entries with a `media_key`. Until the escaping is live-tested, the text matches either as returned or with `&amp;`, `&lt;` and `&gt;` unescaped. It claims a post only if exactly one has `created_at` at or after 30 s before the second of the send (server clock skew), that text (NFC, trimmed) equal to the sent text, and, for a reply, a `replied_to` reference to the previous item; anything else is inconclusive and ends `unconfirmed`, never re-sent. It never answers `absent`. **Live-test items:** which field parameter name the API accepts; whether `text` comes back HTML-escaped (`&amp;`); whether `expanded_url` keeps a bare domain as typed (Kronaut drops an added `http(s)://` when the sent text has the link without one).
- **Rate limits** (X3). `POST /2/tweets` 100 per 15 min per user, 10,000 per 24 h per app; `GET /2/users/:id/tweets` 900 per 15 min per user; `GET /2/users/me` 75 per 15 min per user; `POST /2/media/upload` and `/2/media/metadata` 500 per 15 min per user, 50,000 per 24 h per app. Headers `x-rate-limit-limit`, `x-rate-limit-remaining`, `x-rate-limit-reset` (a Unix timestamp). A 429 lasts until the window resets.
  - Kronaut's mapping: buckets `posts_15min` (account, 100) and `posts_day` (app, 10,000), one per post. 429 → `rate_limited` until `x-rate-limit-reset` (capped at 24 h; a reset already past is ignored), else `Retry-After`, else 15 min. Scope `app` for a `usage-capped` problem, else `account`.
- **Errors** (X14). Problem bodies `{type, title, detail}` with `type` `https://api.x.com/2/problems/<name>` (`usage-capped`, `rate-limit-exceeded`, `client-forbidden`, `invalid-request`, …); 429 means a rate limit or a usage cap.
  - Kronaut's mapping: 402, or 403 mentioning credits → permanent `credits_depleted`; other 403 → permanent `forbidden`; 400 → `invalid_request`; 404 → `not_found`; 401 → `auth_expired`, ambiguous on the `public` step; 5xx and timeouts → ambiguous after the send, else transient. The detail is `http_<status>` or `<status>/<problem name>`, never the body.
- **Duplicates and idempotency.** The docs have no idempotency key and no documented duplicate-content error code.
- **Data retention.** Stored X content must follow deletions on X: the manifest sets `dataRetention` 7 days after disconnect and 30 days after `needs_reauth`, as for YouTube and Pinterest.
- **Analytics** (X1, X3, X9, X13, X14, X21–X23; checked 2026-11-26). Kronaut's mapping is ADR-0068.
  - Post lookup (X21): `GET /2/tweets`, `ids` 1–100 Post ids (`^[0-9]{1,19}$`, comma-separated), scopes `tweet.read` and `users.read`. The reference names the field parameter `post.fields` and the repost count `repost_count`; the fields guide (X13) and the metrics page (X22) use `tweet.fields` and `retweet_count`. `public_metrics` holds `like_count`, `reply_count`, `quote_count`, `bookmark_count` and `impression_count` ("Number of times this Post has been viewed") as integers. A 200 "may include both `data` and `errors`": a missing Post is an `errors[]` entry with `resource_id`, `resource_type` and `type` `https://api.x.com/2/problems/resource-not-found`, and `not-authorized-for-resource` covers "private/protected content" (X14).
  - Metrics (X22): public metrics come "with any authentication"; non-public and organic metrics need user context, only for posts the user owns, and are "only available for posts created within the last 30 days".
  - Followers (X9, X13): `GET /2/users/me` takes `user.fields=public_metrics`; `public_metrics` has `followers_count`, `following_count` and `listed_count` (all required) plus a post count, named `post_count` in the reference and `tweet_count` in the fields guide.
  - Rate limits (X3): `GET /2/tweets` 5,000 per 15 min per user and 3,500 per app; `GET /2/users/me` 75 per 15 min per user, no app limit listed; no 24 h limit for either.
  - Pricing (X1): "Post read" $0.005 and "User read" $0.010 per resource returned; a resource already charged in the same UTC day isn't charged again (a "soft guarantee"); pay-per-use is capped at 3 million Post reads per billing cycle. The page says requests are blocked at a negative balance or a spending limit, with no status code.
  - Deletion (X23): "you must delete or modify any content you have if it is deleted or modified on X", which includes content "made private or gained protected status", "as soon as reasonably possible, or within 24 hours after receiving a request".
  - Kronaut's mapping: `capabilities.analytics`; pulls 24 h, 7 days and 29 days after publishing and follower counts every 7 days (manifest `analytics`), about $0.015 per post and $0.04 per channel a month. Batches of 100 ids with `tweet.fields=public_metrics` (the field name the verify read already uses; which one the API takes is a live-test item), `retweet_count` or else `repost_count` → `reposts`, the other counts as in the pipeline doc; no non-public or organic metrics. `resource-not-found` and `not-authorized-for-resource` → permanent `not_found`, which ends the pulls and deletes the post's snapshots (`purgeOnMissing`); another problem or an id missing from both lists → `transient`; any other permanent failure of the whole request (400, 403 without credits, 404) → `transient`, so it retries and moves to the next step instead of ending or purging every post in the batch. `credits_depleted` (402, or 403 mentioning credits, as for posting) moves the channel's reads 24 h ahead. Followers from `followers_count`; the same read refreshes the name, username and profile URL. **Live-test items:** `tweet.fields` vs `post.fields` and `retweet_count` vs `repost_count`; the status of an out-of-credits read.
- **Not in this provider yet:** GIF.
- **Repeats and duplicates** (ADR-0066): the manifest sets `noRepeats` (no evergreen fill, no repeat; RSS stays allowed) and `warnDuplicateText` (the composer and the RSS feed form warn when 2+ X channels would get the same text), from the Developer Policy: "Never post identical or substantially similar content across multiple accounts" (https://docs.x.com/developer-terms/policy, checked 2026-11-23).

**Pinterest** (API v5, `api.pinterest.com`)

Pinterest section verified 2026-11-17 (P1–P7); video and carousel Pins verified 2026-11-23 (P4–P6); analytics verified 2026-11-23 (P6, P8); app registration and access tiers re-checked 2026-11-30 (P2, P9). Kronaut's mapping is ADR-0063.
- **Login** (P1). Authorize at `https://www.pinterest.com/oauth/` with `client_id`, `redirect_uri`, `response_type=code`, `scope` (commas or spaces) and `state`. PKCE isn't mentioned.
  - Token: `POST https://api.pinterest.com/v5/oauth/token`, form-encoded, `Authorization: Basic base64(client_id:client_secret)`. `grant_type=authorization_code` with `code` and `redirect_uri`; refresh with `grant_type=refresh_token` and `refresh_token`.
  - Access tokens (`pina…`) last 30 days (`expires_in` 2592000). Apps created on or after 2025-09-25 get a continuous refresh token (`pinr…`) with a 60-day window; `continuous_refresh=true` asks for one on older apps and is ignored on newer ones (P1, P6 `OauthAccessTokenCreate`). Each refresh returns a new `refresh_token` with `refresh_token_expires_in` (5184000) and `refresh_token_expires_at` (Unix seconds), so the grant is `rotating`. The response's `scope` is space-separated in the example.
  - Tokens are invalidated by a username or password change, without notice (P1).
  - Kronaut's mapping: scopes `boards:read,boards:write,pins:read,pins:write,user_accounts:read`, no `*_secret` scopes; a missing scope fails the connect. It sends `continuous_refresh=true` on the code exchange. 400 on refresh → `auth_revoked`, 401 → `app_config` `client_invalid` (an assumption: the token errors aren't documented).
- **Account** (P6). `GET /v5/user_account` (`user_accounts:read`) returns `id`, `username`, `follower_count` and, for business accounts, `business_name`.
  - Kronaut's mapping: one Pinterest account is one channel: `providerAccountId` and `subjectId` are the user id, `handle` the username, `displayName` the business name or else the username, `profileUrl` `https://www.pinterest.com/<username>/`.
- **Boards** (P6). `GET /v5/boards` (`boards:read`) lists the account's boards and the group boards it collaborates on; `privacy` is `ALL`, `PUBLIC`, `PROTECTED`, `SECRET` or `PUBLIC_AND_SECRET`; `page_size` 1–250 (default 25); paging by `bookmark`. A Board requires `id` and `name`.
  - Kronaut's mapping (ADR-0063): connect stores the `PUBLIC` boards, id and name, at most 500, sorted by name, in the account's `capabilities`; the composer offers them as the required `boardId` setting. A reconnect replaces the list; an account with no public boards connects and the composer says to create one and reconnect.
- **Pins** (P4, P6). `POST /v5/pins` (`boards:read`, `boards:write`, `pins:read`, `pins:write`) returns 200 or 201 with a Pin. Body: `board_id`, `title` ≤ 100, `description` ≤ 800, `link` ≤ 2,048, `alt_text` ≤ 500, `media_source`. `image_base64` needs `source_type`, `content_type` (`image/jpeg` or `image/png`) and `data`; `image_url` takes a URL. A Pin's `id` is digits; `created_at` is a date-time.
  - Image Pins (P5): PNG or JPEG, up to 20 MB, 2:3 recommended.
  - Kronaut's mapping: post type `pin`, one image, one `public` step `create`; the text is the description, the image goes as `image_base64` (a self-hosted install may have no public media URL). Kronaut's own limit is 8 MB, below Pinterest's 20 MB: the image travels inside the one `public` request, and a slow upload that hits the egress deadline would end `unconfirmed`. Title and link are optional settings and apply to every post type.
- **Video Pins** (P4, P5, P6; verified 2026-11-23).
  - `POST /v5/media` (`pins:read`, `pins:write`) with `{"media_type": "video"}` returns `media_id`, `media_type`, `upload_url` and `upload_parameters` (keys `Content-Type`, `key`, `policy`, `x-amz-algorithm`, `x-amz-credential`, `x-amz-date`, `x-amz-security-token`, `x-amz-signature`) (P6).
  - The upload is a multipart POST to `upload_url` with every `upload_parameters` field plus the file; "No Bearer Authorization is needed"; success is `204 No Content`. The example host is `https://pinterest-media-upload.s3-accelerate.amazonaws.com/` (P4).
  - `GET /v5/media/{media_id}` (`pins:read`) returns `status`: `registered`, `processing`, `succeeded` or `failed`; create the Pin once it is `succeeded` (P4, P6). `creative_type` may read `REGULAR` while the video processes (P4).
  - The Pin's `media_source` is `PinMediaSourceVideoID`: `source_type` `video_id` and `media_id` (`^\d+$`) are required; `cover_image_url`, `cover_image_data`, `cover_image_content_type` and `cover_image_key_frame_time` (integer ≥ 0, seconds) are optional (P6). P4 says a valid cover image URL avoids a 400.
  - Files: .mp4, .mov or .m4v (P4); up to 2 GB, 4 s–15 min (P5, the ad specs page, which also covers organic Pins).
  - Kronaut's mapping: post type `video`, one MP4, up to 50 MB (the file goes in one multipart POST, built in memory, under the 30 s provider egress deadline; 50 MB needs about 13 Mbit/s sustained), 4 s–15 min, no aspect bounds. Steps `register` (`private`), `upload` (`private`) and `create` (`public`); polled every 30 s for up to 30 min. Kronaut checkpoints only `mediaId`, then `uploaded`; never `upload_url` or `upload_parameters`, which carry signed AWS credentials, so an interrupted upload registers a new media id. The upload goes only to `https:` on exactly `pinterest-media-upload.s3-accelerate.amazonaws.com` (another host is permanent `upload_host_unexpected`, with nothing sent), without the Bearer token; any 2xx counts, any other status is transient. Status `registered` or `processing` → pending; `failed` → permanent `video_processing_failed`; anything else → transient. The Pin goes with `cover_image_key_frame_time: 0` and no cover image. Alt text is the video's alt text as the Pin's `alt_text`. An upload that hits the egress deadline is transient `timeout`; nothing is public yet. A longer upload deadline is a follow-up that needs a pipeline decision, because the publishing pipeline (`docs/architecture/05-publishing-pipeline.md`) uses the egress timeout to tell an in-flight verify run apart.
- **Carousel Pins** (P5, P6; verified 2026-11-23). `PinMediaSourceImagesBase64`: `source_type` `multiple_image_base64` and `items`, 2–5 of `{content_type (image/jpeg or image/png), data, title?, description?, link?}`, plus an optional `index` (P6). P5: 2–5 PNG or JPEG images, 20 MB each, 1:1 or 2:3.
  - Kronaut's mapping: post type `carousel`, 2–5 JPEG or PNG images, 8 MB each (the images travel inside the `public` request, as for `pin`), one `public` step `create`. The images together may be at most 8 MB (permanent `images_too_large`; the composer warns first): every image goes base64 inside the one `public` request under the 30 s egress deadline, so the total gets the same worst case as a one-image Pin. Items carry only `content_type` and `data`, no per-item title, description or link, and no `index`. The Pin-level `alt_text` is the **first** image's alt text; the others aren't sent.
- **Read back** (P6). `GET /v5/boards/{board_id}/pins` (`boards:read`, `pins:read`) returns `items` and `bookmark`; the order isn't documented.
  - Kronaut's mapping: `verify.mode` `list_recent_match`, window 1 h. It reads the board's first 100 Pins and claims one only if exactly one has `created_at` at or after the second of the send and the same title, description and link, and the same alt text when the post has one; anything else is inconclusive and ends `unconfirmed`. A post with no title, text and link is never claimed, because any other image-only Pin on the board would match. It never answers `absent`: that would need the list order, which isn't documented. Whether `created_at` carries an offset isn't documented; a bare time is read as UTC. **Live-test items:** the list order and whether the link comes back unchanged; whether the list reports video and carousel Pins, and their alt text.
- **Analytics** (P6, P8; verified 2026-11-23).
  - `GET /v5/pins/{pin_id}/analytics` (`pins:read`): `start_date` and `end_date` are required, UTC, `YYYY-MM-DD`; the start may be at most 90 days back from today and the range at most 90 days. `metric_types` is required, comma-separated; the standard values are `IMPRESSION`, `OUTBOUND_CLICK`, `PIN_CLICK`, `SAVE`, `SAVE_RATE`, `TOTAL_COMMENTS`, `TOTAL_REACTIONS`, `USER_FOLLOW` and `PROFILE_VISIT`, and video Pins add `VIDEO_*` and `QUARTILE_95_PERCENT_VIEW` metrics. `app_types` defaults to `ALL`, `split_field` to `NO_SPLIT`.
  - The response is a map of `PinAnalyticsMetricsResponse` whose key isn't documented; each has `lifetime_metrics` (integers), `summary_metrics` (numbers) and `daily_metrics`. A Pin created before 2023-03-20 has lifetime metrics only for video and Idea Pins; later Pins have them for every format.
  - `GET /v5/pins/analytics` takes up to 100 Pins at once, but is in beta and "not available to all apps".
  - Kronaut's mapping: one call per Pin; `IMPRESSION` → `views`, `SAVE` → `saves`, `OUTBOUND_CLICK` → `link_clicks`, `TOTAL_REACTIONS` → `reactions`, `TOTAL_COMMENTS` → `comments`; no video metrics and no Pin clicks. It reads `lifetime_metrics` and, for a metric missing there, `summary_metrics` over today (UTC) and the 89 days before, which covers the whole life of a Pin because pulls stop at 30 days. A metric in neither is NULL. A Pin id that isn't digits is permanent `remote_id_invalid` without a call; 404 is permanent `not_found`; other errors map as below. Followers are `follower_count` from `GET /v5/user_account`, which also refreshes the channel's name, handle and profile URL. Storing them is ADR-0065.
- **Live-test items for video and carousel:** a video Pin with `cover_image_key_frame_time` and no cover image URL; whether `upload_url` always uses the P4 example host; the 204 on upload; whether carousels must keep to 1:1 or 2:3 (Kronaut sets no aspect bounds).
- **App registration** (P9, checked 2026-11-30). The app owner needs a business account with a verified email and accepts the Developer Terms under **My apps**. **Connect app** submits a request form; Pinterest reviews it and answers by email, and the app ID and secret exist only after approval. Redirect URIs go under My apps → **Manage** → **Configure**. Kronaut's setup caveat is `trial_access` (ADR-0074).
- **Access tiers** (P2, re-checked 2026-11-30). An approved app starts on Trial; Standard is requested with **Upgrade** under My apps. On **Trial**, Pins and boards created are visible only to their creator ("Sandbox entities"); Standard access needs a screen recording of the OAuth flow. Apps registered on or after **2026-09-14** may get `403 PINNER_DATA_ACCESS_DENIED` when they read boards or Pins of **non-business** users without Pinterest's authorization; no response body is documented.
- **Rate limits** (P3). Standard: 100 requests per second per user per app overall; `org_write` 100 per minute and `org_read` 1,000 per minute per user per app. Trial: 1,000 requests per day per app, `org_write` 300 per day. Headers `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset`.
  - Kronaut's mapping: an account bucket `org_write_minute` of 100 per minute, one per post. A video Pin makes two `org_write` calls (`POST /v5/media`, `POST /v5/pins`), plus one more `POST /v5/media` for each re-registered upload; the bucket still charges 1 per post because the manifest has no per-post-type cost, and a 429 is handled through `rate_limited`. **Assumption:** `x-ratelimit-reset` is read as seconds until the reset (its unit isn't documented); without it, `Retry-After`, else 1 minute.
- **Errors** (P6). The body is `{code, message}` (`code` an integer). No board-not-found code is documented.
  - Kronaut's mapping: 401 → `auth_expired`, ambiguous on the `public` step; 403 containing `PINNER_DATA_ACCESS_DENIED` → permanent `business_account_required`; other 403 → permanent `forbidden`; 404 on create → permanent `board_gone` (reconnect to refresh the boards); 400 → permanent `invalid_request`; a non-2xx on the S3 upload → transient (nothing is public yet); 429 → `rate_limited` (account) until the reset; 5xx and timeouts → ambiguous after the send, else transient.
- **Developer guidelines** (P7, checked 2026-11-17).
  - "You may not store any information accessed through any Pinterest Materials including the API" (the exception is campaign analytics for your own account). Kronaut stores the board ids and names (ADR-0063), and Pin metrics and the follower count (ADR-0065); the risk is accepted.
  - "If your app allows end users to schedule Pin publishing, the end user must choose each Pin to be published." Kronaut's mapping: the manifest sets `manualOnly` (ADR-0064). An RSS feed in queue mode, the evergreen fill and a repeat can't schedule to a Pinterest channel; a draft-mode feed and CSV import stay allowed, because a person schedules each draft and confirms each import.
  - A bring-your-own-key app must keep the user's API credentials locally.
- **Disconnect.** No revoke call yet; disconnecting deletes Kronaut's tokens only.

**Google Business Profile**
- **API access.** Requires an application with a GBP that has been **verified and active for 60+ days**, plus a website. Quota-increase forms are not the path.
- **Edits.** **10 edits per minute per profile, which cannot be increased.**
- **Local posts.** `localPosts` is still v4. `state` is PROCESSING, LIVE, REJECTED, SCHEDULED or RECURRING, so posts are async with a possible policy rejection.
  - Native `scheduledTime` is supported.

**Analytics** (checked 2026-10-29 against the official docs linked below)
- **Mastodon.** `GET /api/v1/statuses/:id` returns `replies_count`, `reblogs_count`, `favourites_count`, and `quotes_count` from 4.5.0, so older servers lack it. A public status needs no token; a private one needs `read:statuses`, which Kronaut already requests. `GET /api/v1/statuses?id[]=…` batches from 4.3.0; its maximum isn't documented, and it may return fewer statuses than asked. Rate limits: 300 per 5 min per account and per IP. `verify_credentials` returns `followers_count`. These are live counters, with no history. Sources: https://docs.joinmastodon.org/methods/statuses/, https://docs.joinmastodon.org/entities/Status/, https://docs.joinmastodon.org/api/rate-limits/
- **Bluesky.** `app.bsky.feed.getPosts` takes up to 25 URIs and returns `likeCount`, `repostCount`, `replyCount`, `quoteCount` and `bookmarkCount`. `app.bsky.actor.getProfile` returns `followersCount`. The public AppView `public.api.bsky.app` needs no auth; it is cached and its limits aren't published. Live counters, with no history. Sources: the `bluesky-social/atproto` lexicons `app/bsky/feed/getPosts.json`, `app/bsky/feed/defs.json`, `app/bsky/actor/defs.json`, and `bluesky-social/bsky-docs` `docs/advanced-guides/rate-limits.md`.
- **Facebook Page.**
  - Public counts: `GET /{post-id}?fields=shares,reactions.limit(0).summary(total_count),comments.limit(0).summary(total_count)` with the Page token (`pages_read_engagement`).
  - Real insights (`/{post-id}/insights`: `post_media_view`, `post_total_media_view_unique`, `post_clicks`, `post_reactions_by_type_total`, video metrics) need `read_insights` and a Page with 100+ likes. They cover the last 2 years and mostly refresh daily. All `post_impressions*` metrics are gone (2025-06-15 / 2025-11-15).
  - Sources: https://developers.facebook.com/docs/graph-api/reference/post/, https://developers.facebook.com/docs/graph-api/reference/insights/, https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics
  - `shares` is a struct with a `count` key; the reference doesn't say whether it's omitted at 0, so a missing `shares` is stored as NULL. `reactions` and `comments` take `summary=total_count`; comments' `total_count` can exceed the visible comments (privacy, deletion). The Page `followers_count` field is documented, but the reference names no permission for it, and its Page-owned-data permissions include `pages_read_user_content`, which Kronaut doesn't request, so Kronaut reads no Facebook follower count. Checked 2026-10-29: https://developers.facebook.com/docs/graph-api/reference/object/reactions/, https://developers.facebook.com/docs/graph-api/reference/object/comments/, https://developers.facebook.com/docs/graph-api/reference/page/
  - Checked 2026-10-29: `post_media_view` ("the number of times your content was played or displayed") and `post_total_media_view_unique` (unique media viewers) are `lifetime` metrics. Insights need `read_insights` and `pages_read_engagement` and a Page token from someone with the `ANALYZE` task, and exist only for Pages with 100+ likes. The post insights edge lists error `200` (permissions) and `100`; neither page shows a response body or says what a Page under 100 likes gets back. Sources: https://developers.facebook.com/docs/graph-api/reference/insights, https://developers.facebook.com/docs/graph-api/reference/post/insights
- **Instagram.**
  - `GET /{ig-media-id}/insights` needs `instagram_business_manage_insights`. Metrics: `views`, `reach`, `likes`, `comments`, `saved`, `shares`, `reposts`, `total_interactions`, plus Reels watch-time metrics. Up to 48 h delay, 2 years kept. Missing data comes back as an empty set, not 0.
  - Removed: `video_views` (2025-01-08); `plays` and `impressions` (2025-04-21; `impressions` only for media created on or after 2024-07-02).
  - Album children have no insights.
  - Story metrics live 24 h, and values under 5 return error 10.
  - Accounts outside the app's roles need Advanced Access.
  - Sources: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights, https://developers.facebook.com/docs/graph-api/changelog/version22.0/
  - Checked 2026-10-29: with Instagram Login, `GET /{ig-media-id}?fields=like_count,comments_count` needs only `instagram_business_basic`; `like_count` is left out when the owner hides like counts. `media_product_type` (`AD`, `FEED`, `STORY`, `REELS`) is "Available for Instagram API with Facebook Login only", and `media_type` is only `CAROUSEL_ALBUM`, `IMAGE` or `VIDEO`, so the media object can't tell a story from a feed post. `views`, `reach`, `shares` and `reposts` cover feed, Reels and stories; `saved` only feed and Reels. The period is always `lifetime`; missing data is an empty `data` array, not 0; the story error reads `(#10) Not enough viewers for the media to show insights`. The error for a missing insights permission is undocumented. Sources: https://developers.facebook.com/docs/instagram-platform/reference/instagram-media, https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights
- **Threads.** `GET /{media-id}/insights?metric=views,likes,replies,reposts,quotes,shares` and `/{user-id}/threads_insights` (`followers_count`) need `threads_manage_insights`, which goes through App Review. `views` and `shares` are in development. Source: https://developers.facebook.com/docs/threads/insights
  - Checked 2026-10-29: `followers_count` is a Total Value metric (`data[].total_value.value`) and takes no `since`/`until`; the 100-follower minimum applies only to demographics. The code exchange returns `{access_token, token_type, user_id}` and no scopes; `GET https://graph.threads.com/v1.0/debug_token?input_token=…&access_token=TH|{app-id}|{app-secret}` returns `data.is_valid` and `data.scopes` (the granted permissions). No error code for a missing insights permission is documented. Sources: https://developers.facebook.com/docs/threads/insights, https://developers.facebook.com/docs/threads/get-started/get-access-tokens-and-permissions, https://developers.facebook.com/documentation/threads/troubleshooting/debug-access-token.md
- **LinkedIn.** Member post statistics (`memberCreatorPostAnalytics`) need `r_member_postAnalytics`, which comes only with the Community Management API for registered legal organizations. `w_member_social` gives no stats. Source: https://learn.microsoft.com/en-us/linkedin/marketing/community-management/members/post-statistics?view=li-lms-2026-10

**Network app setup** (checked 2026-11-30 against the official docs linked below; the source of the setup guides, ADR-0073 and ADR-0074). Console labels are quoted as the docs spell them; a label the docs don't show is marked "not confirmed" and the guides avoid it.

- **Bluesky.** No developer console and no registration: the `client_id` is the URL of a client metadata JSON that the authorization server fetches. It must be `https://`, with no port, answer 200 without a redirect with `application/json`, and its document's `client_id` must equal the URL. Kronaut serves it at `/oauth/bluesky/oauth-client-metadata.json`, so `KRONAUT_PUBLIC_URL` must be public HTTPS on the default port. `transition:generic` is still defined, but the spec plans to deprecate and later remove the transitional scopes, with no date. No setup caveat applies. Sources: https://atproto.com/specs/oauth, https://atproto.com/specs/permission
- **Discord.** Developer Portal → "Create App" → name → **Create**. **OAuth2** → **Redirects** takes the callback; Client ID and Client Secret are under OAuth2 → General (the reset button's label is not confirmed). `webhook.incoming` and `guilds` are open scopes, not partner-only. No setup caveat applies. Sources: https://docs.discord.com/developers/quick-start/getting-started, https://docs.discord.com/developers/discord-social-sdk/development-guides/account-linking-on-web, https://docs.discord.com/developers/topics/oauth2
- **Discord bot.** The same application. The bot token comes from **Bot** → **Token** → "Reset Token". `bot` with `response_type=code` is the documented advanced bot authorization, which redirects to the registered URI. The docs recommend requiring the OAuth2 code grant in the bot's settings, otherwise `guild_id` is only a hint (the toggle's label is not confirmed). No setup caveat applies. Source: https://docs.discord.com/developers/topics/oauth2
- **Facebook Page.** Create the app with the use case "Manage everything on your Page", then **Dashboard** → "Customize the Manage everything on your Page use case" → **Add** per permission. On a Business app the redirect URI goes under **Facebook Login for Business** → **Settings** → Redirect URI ("Check URI", "Save changes"). The "Data Deletion Request URL" in the app's basic settings is required before **Publish**. The deauthorize field's location and where the App ID and secret are shown are not confirmed. Caveats: `app_review` (Standard Access covers only people with a role on the app; Advanced Access is approved per permission) and `business_verification` (required for Advanced Access). Open, tracked apart from the guides: Meta lists `pages_manage_engagement` as depending on `pages_read_user_content`, which Kronaut doesn't request; and for Facebook Login for Business Meta advises `config_id` over `scope`, which Kronaut sends. A live test on a new Business app settles both. Sources: https://developers.facebook.com/documentation/pages-api/create-an-app, https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback, https://developers.facebook.com/docs/graph-api/overview/access-levels, https://developers.facebook.com/docs/permissions, https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business
- **Threads.** Create the app with the Threads use case; **Use cases** → the Threads API use case → **Add** per permission (`threads_basic` is required). **Settings** holds "Client OAuth Settings" (redirect URIs), "Deauthorize callback URL" and "Data Deletion Requests URL", plus the **Threads app ID** and **Threads app secret**. Testers: Settings → "Add or Remove Threads Test Users" → App roles → **Add People** → Threads Tester; the invitee accepts under Account Settings → Website permissions. Caveat: `app_review` (users without a role need each permission approved and the app published). Business Verification isn't mentioned for Threads, so it isn't declared. Sources: https://developers.facebook.com/docs/threads/get-started, https://developers.facebook.com/docs/development/create-an-app/threads-use-case
- **LinkedIn.** Create the app at linkedin.com/developers/apps/new. **Products**: add "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn". **Auth**: add the redirect URL; Client ID and Client Secret are shown there. `openid`, `profile` and `w_member_social` are open permissions. `legal_entity` applies only to the Community Management API, which Kronaut doesn't use, so no setup caveat applies. Creating the app needs a LinkedIn Page: "API Products available to individual developers must have a default page associated with them and you must select that default page to proceed", so an owner without one creates a Page first (the form field's exact label is not confirmed). This is a step, not a caveat. Sources: https://www.linkedin.com/help/linkedin/answer/a548360, https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin, https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow, https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access
- **Pinterest.** See App registration and Access tiers above (P2, P9). Caveat: `trial_access` (ADR-0074).
- **YouTube.** Create a Google Cloud project and enable YouTube Data API v3. **Google Auth platform** → **Branding** → **Get Started**: app information, **Audience** (External), contact information, **Create**; scopes under **Data Access** → "Add or Remove Scopes". **Clients** → **Create Client** → **Web application** → authorized redirect URI → **Create**; the client ID and secret belong to that client. **Publish app** under Audience moves it to production. Caveats: `test_mode_token_expiry` (External in Testing gives refresh tokens that expire after 7 days, and at most 100 test users) and `app_review` (an unverified app is capped at 100 new users). The quota is free, so `paid_usage` doesn't apply. Sources: https://developers.google.com/youtube/v3/getting-started, https://developers.google.com/workspace/guides/configure-oauth-consent, https://support.google.com/cloud/answer/15549945, https://support.google.com/cloud/answer/7454865, https://developers.google.com/youtube/v3/guides/auth/server-side-web-apps

## Sources

- U1 https://github.com/nodejs/undici/blob/main/docs/docs/api/DiagnosticsChannel.md
- M1 https://developers.facebook.com/documentation/instagram-platform/content-publishing
- M2 https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media
- M3 https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/business-login
- M4 https://developers.facebook.com/docs/graph-api/guides/error-handling
- M5 https://developers.facebook.com/docs/graph-api/overview/rate-limiting
- M6 https://developers.facebook.com/docs/graph-api/overview/access-levels
- M7 https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived
- M8 https://developers.facebook.com/docs/pages-api/posts
- M9 https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-container
- M10 https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit
- M11 https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/error-codes
- M12 https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media
- M13 https://developers.facebook.com/documentation/instagram-platform/reference/access_token
- M14 https://developers.facebook.com/documentation/instagram-platform/reference/refresh_access_token
- M15 https://developers.facebook.com/documentation/instagram-platform/changelog
- M16 https://developers.facebook.com/docs/graph-api/changelog/versions
- M17 https://developers.facebook.com/documentation/instagram-platform/reference/oauth-authorize
- M18 https://developers.facebook.com/documentation/instagram-platform/reference/me
- M19 https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started
- M20 https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media_publish
- M21 https://developers.facebook.com/documentation/instagram-platform/overview
- M22 https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login (with its `/authentication` and `/get-started` pages)
- M23 https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/migration-guide
- M24 https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app
- M25 https://developers.facebook.com/documentation/instagram-platform/app-review
- M26 https://developers.facebook.com/docs/graph-api/guides/secure-requests
- M27 https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/data-deletion-callback
- M28 https://developers.facebook.com/docs/graph-api/guides/versioning
- M29 https://developers.facebook.com/documentation/pages-api/overview
- M30 https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow
- M31 https://developers.facebook.com/documentation/facebook-login/security
- M32 https://developers.facebook.com/documentation/facebook-login/guides/access-tokens
- M33 https://developers.facebook.com/documentation/pages-api/getting-started
- M34 https://developers.facebook.com/documentation/pages-api/manage-pages
- M35 https://developers.facebook.com/docs/graph-api/reference/page/feed
- M36 https://developers.facebook.com/docs/graph-api/reference/page/photos
- M37 https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business
- M38 https://developers.facebook.com/documentation/pages-api/create-an-app
- M39 https://developers.facebook.com/documentation/facebook-login/auth-vs-data
- M40 https://developers.facebook.com/blog/post/2012/09/05/platform-updates--operation-developer-love/
- M41 https://developers.facebook.com/docs/graph-api/reference/debug_token
- M42 https://developers.facebook.com/docs/facebook-login/access-tokens/debugging-and-error-handling
- M43 https://developers.facebook.com/documentation/facebook-login/access-tokens/security
- M44 https://developers.facebook.com/documentation/facebook-login/guides/permissions/request-revoke
- M45 https://developers.facebook.com/documentation/facebook-login/guides/permissions
- M46 https://developers.facebook.com/docs/permissions
- M47 https://developers.facebook.com/docs/graph-api/reference/user/accounts
- M48 https://developers.facebook.com/docs/graph-api/reference/page
- M49 https://developers.facebook.com/docs/graph-api/results
- M50 https://developers.facebook.com/docs/graph-api/reference/page-post
- M51 https://developers.facebook.com/docs/graph-api/reference/page/published_posts
- M52 https://developers.facebook.com/documentation/pages-api/error-codes
- M53 https://developers.facebook.com/docs/graph-api/changelog/version26.0
- M54 https://developers.facebook.com/docs/graph-api/changelog/version25.0
- M55 https://developers.facebook.com/documentation/pages-api/changelog
- M56 https://developers.facebook.com/docs/graph-api/changelog/version22.0
- M57 https://developers.facebook.com/docs/graph-api/changelog/non-versioned-changes/nvc-2025
- M58 https://developers.facebook.com/docs/graph-api/changelog/version24.0 (also version23.0, and https://developers.facebook.com/docs/graph-api/changelog/out-of-cycle-changes)
- M59 https://developers.facebook.com/docs/video-api/guides/publishing
- M60 https://developers.facebook.com/docs/video-api/guides/reels-publishing
- M61 https://developers.facebook.com/docs/graph-api/reference/page/videos/
- M62 https://developers.facebook.com/docs/graph-api/reference/page/video_reels/
- M63 https://developers.facebook.com/docs/graph-api/reference/video/thumbnails/
- M64 https://developers.facebook.com/docs/video-api/overview
- M65 https://developers.facebook.com/docs/graph-api/reference/video/
- M66 https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-media/comments
- M67 https://developers.facebook.com/docs/graph-api/reference/object/comments
- T1 https://developers.facebook.com/docs/threads/posts
- T2 https://developers.facebook.com/docs/threads/overview
- T3 https://developers.facebook.com/docs/threads/get-started/get-access-tokens-and-permissions
- T4 https://developers.facebook.com/docs/threads/get-started/long-lived-tokens
- T5 https://developers.facebook.com/docs/threads/get-started (with https://developers.facebook.com/docs/development/create-an-app/threads-use-case)
- T6 https://developers.facebook.com/docs/threads/threads-profiles
- T7 https://developers.facebook.com/docs/threads/troubleshooting
- T8 https://developers.facebook.com/docs/threads/threads-media
- T9 https://developers.facebook.com/docs/threads/reference/publishing
- T10 https://developers.facebook.com/documentation/threads/retrieve-and-manage-replies/create-replies
- B1 https://bsky.network/docs/rate-limits (docs.bsky.app now 308-redirects to bsky.network)
- B2 https://atproto.com/specs/oauth
- B3 https://github.com/bluesky-social/bsky/tree/main/lexicons (canonical for `app.bsky.*`: app/bsky/feed/post, embed/images, embed/gallery, embed/external, embed/video, richtext/facet, video/getUploadLimits, authCreatePosts)
- B4 https://bsky.network/docs/about-bluesky-content/posts
- B5 https://atproto.com/specs/handle
- B6 https://atproto.com/specs/did
- B7 https://atproto.com/specs/blob
- B8 https://atproto.com/specs/record-key
- B9 https://atproto.com/specs/xrpc
- B10 https://bsky.social/.well-known/oauth-authorization-server
- B11 https://github.com/bluesky-social/atproto/tree/main/lexicons (canonical for `com.atproto.*`: com/atproto/repo/createRecord, getRecord, putRecord, uploadBlob)
- B12 https://atproto.com/specs/permission
- B13 https://atproto.com/guides/oauth-patterns and https://atproto.com/guides/permission-requests
- B14 https://atproto.com/specs/tid
- B15 https://web.plc.directory/spec/v0.1/did-plc and https://w3c-ccg.github.io/did-method-web/
- B16 https://datatracker.ietf.org/doc/html/rfc9449 (DPoP, referenced by B2)
- B17 Live checks on 2026-10-23: a Bluesky-hosted PDS's `/.well-known/oauth-protected-resource`, its unauthenticated `getRecord` miss, and `use_dpop_nonce` responses from bsky.social `/oauth/par`, `/oauth/token` and the PDS
- B18 https://github.com/bluesky-social/bsky-docs/blob/main/docs/tutorials/video.mdx
- B19 Live check on 2026-10-27: unauthenticated `GET https://video.bsky.app/xrpc/app.bsky.video.getUploadLimits` returned 401
- MA1 https://docs.joinmastodon.org/methods/statuses/
- MA2 https://docs.joinmastodon.org/api/rate-limits/
- MA3 https://docs.joinmastodon.org/methods/media/
- MA4 https://docs.joinmastodon.org/methods/oauth/
- MA5 https://docs.joinmastodon.org/entities/Instance/
- MA6 https://docs.joinmastodon.org/methods/apps/
- MA7 https://docs.joinmastodon.org/methods/accounts/
- MA8 https://docs.joinmastodon.org/user/posting/
- L1 https://learn.microsoft.com/en-us/linkedin/shared/authentication/programmatic-refresh-tokens
- L2 https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin
- L3 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api
- L4 https://learn.microsoft.com/en-us/linkedin/marketing/versioning
- L5 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format
- L6 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/videos-api
- L7 https://learn.microsoft.com/en-us/linkedin/marketing/community-management-app-review
- L8 https://learn.microsoft.com/en-us/linkedin/marketing/integrations/migrations
- L9 https://learn.microsoft.com/en-us/linkedin/marketing/error-responses
- L10 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/images-api
- L11 https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/error-handling
- L12 https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow
- L13 https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow-native
- L14 https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/sign-in-with-linkedin-v2
- L15 https://www.linkedin.com/oauth/.well-known/openid-configuration (live document)
- L16 https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access
- L17 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/ugc-post-api
- L18 https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api
- L19 https://learn.microsoft.com/en-us/linkedin/shared/authentication/token-introspection
- L20 https://learn.microsoft.com/en-us/linkedin/marketing/integrations/recent-changes
- L21 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/vector-asset-api
- L22 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/post-api-schema
- L23 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/multiimage-post-api
- L24 https://learn.microsoft.com/en-us/linkedin/shared/api-guide/concepts/rate-limits
- L25 https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/migration-faq (last updated 2023)
- L26 https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/comments-api
- Y1 https://developers.google.com/youtube/v3/determine_quota_cost
- Y2 https://developers.google.com/youtube/v3/docs/videos/insert
- Y3 https://developers.google.com/youtube/v3/revision_history
- Y4 https://developers.google.com/youtube/v3/docs/videos
- Y5 https://developers.google.com/youtube/v3/guides/using_resumable_upload_protocol
- Y6 https://developers.google.com/youtube/v3/docs/channels/list
- Y7 https://developers.google.com/youtube/v3/docs/errors
- Y8 https://developers.google.com/youtube/terms/developer-policies
- Y9 https://developers.google.com/youtube/v3/docs/videos/list
- Y10 https://developers.google.com/youtube/v3/docs/videos/delete
- Y11 https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits
- Y12 https://support.google.com/youtube/answer/15424877
- Y13 https://developers.google.com/youtube/v3/docs/channels
- Y14 https://developers.google.com/youtube/v3/docs/videos/batchGetStats
- G1 https://developers.google.com/identity/protocols/oauth2
- G2 https://developers.google.com/youtube/v3/guides/auth/server-side-web-apps
- G3 https://developers.google.com/identity/protocols/oauth2/web-server
- G4 https://developers.google.com/identity/openid-connect/openid-connect
- D1 https://docs.discord.com/developers/topics/oauth2
- D2 https://docs.discord.com/developers/resources/webhook
- D3 https://docs.discord.com/developers/topics/rate-limits
- D4 https://docs.discord.com/developers/reference
- D5 https://docs.discord.com/developers/resources/message
- D6 https://docs.discord.com/developers/resources/user
- D7 https://docs.discord.com/developers/topics/opcodes-and-status-codes
- D8 https://docs.discord.com/developers/resources/guild
- D9 https://docs.discord.com/developers/resources/channel
- D10 https://docs.discord.com/developers/topics/permissions
- D11 https://docs.discord.com/developers/events/gateway
- K1 https://developers.tiktok.com/doc/content-sharing-guidelines
- K2 https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- K3 https://developers.tiktok.com/doc/oauth-user-access-token-management
- K4 https://developers.tiktok.com/doc/content-posting-api-media-transfer-guide
- K5 https://developers.tiktok.com/doc/content-posting-api-reference-get-video-status
- K6 https://developers.tiktok.com/doc/content-posting-api-reference-photo-post
- K7 https://developers.tiktok.com/doc/content-posting-api-reference-query-creator-info
- K8 https://developers.tiktok.com/doc/login-kit-web
- K9 https://developers.tiktok.com/docs/en/oauth-refresh-a-user-access-token
- K10 https://developers.tiktok.com/docs/en/oauth-revoke-a-user-access-token
- X1 https://docs.x.com/x-api/getting-started/pricing
- X2 https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code
- X3 https://docs.x.com/x-api/fundamentals/rate-limits
- X4 https://docs.x.com/x-api/media/quickstart/media-upload-chunked
- X5 https://docs.x.com/x-api/media/quickstart/best-practices
- X6 https://docs.x.com/fundamentals/counting-characters
- X7 https://docs.x.com/x-api/posts/create-post
- X8 https://docs.x.com/fundamentals/authentication/oauth-2-0/user-access-token
- X9 https://docs.x.com/x-api/users/get-my-user
- X10 https://docs.x.com/x-api/media/upload-media
- X11 https://docs.x.com/x-api/media/metadata-create
- X12 https://docs.x.com/x-api/users/get-posts
- X13 https://docs.x.com/x-api/fundamentals/fields
- X14 https://docs.x.com/x-api/fundamentals/response-codes-and-errors and https://docs.x.com/x-api/fundamentals/data-dictionary
- X15 https://github.com/twitter/twitter-text/blob/master/config/v3.json (the weight configuration X6 links to; read for its numbers only)
- X16 https://docs.x.com/x-api/media/initialize-media-upload (checked 2026-11-25)
- X17 https://docs.x.com/x-api/media/append-media-upload (checked 2026-11-25)
- X18 https://docs.x.com/x-api/media/finalize-media-upload (checked 2026-11-25)
- X19 https://docs.x.com/x-api/media/get-media-upload-status (checked 2026-11-25)
- X20 https://docs.x.com/x-api/media/introduction (checked 2026-11-25)
- X21 https://docs.x.com/x-api/posts/get-posts-by-ids (checked 2026-11-26)
- X22 https://docs.x.com/x-api/fundamentals/metrics (checked 2026-11-26)
- X23 https://docs.x.com/developer-terms/policy (checked 2026-11-26)
- P1 https://developers.pinterest.com/docs/getting-started/set-up-authentication-and-authorization/
- P2 https://developers.pinterest.com/docs/key-concepts/access-tiers/
- P3 https://developers.pinterest.com/docs/reference/rate-limits/
- P4 https://developers.pinterest.com/docs/work-with-organic-content-and-users/create-boards-and-pins/
- P5 https://help.pinterest.com/en/business/article/pinterest-product-specs
- P6 https://raw.githubusercontent.com/pinterest/api-description/main/v5/openapi.yaml
- P7 https://policy.pinterest.com/en/developer-guidelines
- P8 https://github.com/pinterest/pinterest-python-generated-api-client/blob/main/docs/PinsApi.md (checked 2026-11-23)
- P9 https://developers.pinterest.com/docs/getting-started/connect-app/ (checked 2026-11-30)
- GB1 https://developers.google.com/my-business/content/prereqs
- GB2 https://developers.google.com/my-business/content/limits
- GB3 https://developers.google.com/my-business/reference/rest/v4/accounts.locations.localPosts
- MD1 https://github.com/Medium/medium-api-docs
- TG1 https://core.telegram.org/bots/api
- TG2 https://core.telegram.org/bots/faq
- TG3 https://core.telegram.org/api/links
- TG4 https://core.telegram.org/api/errors
