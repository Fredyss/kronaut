# Operations

- **Self-host setup:** step by step in the [self-hosting guide](../guides/self-hosting.md) (compose stack, secrets, Cloudflare Tunnel and Access).
- **FFmpeg and x264 pins (ADR-0054):** to bump them, change the `ARG`s of the `ffmpeg` stage in `infra/docker/Dockerfile` (FFmpeg release tarball from ffmpeg.org, x264 commit on its `stable` branch, each with a sha256 you computed) and the same values in `tools/licenses/native.ts`; a test fails if the two differ. If ffmpeg.org is unreachable, the build falls back to Debian's byte-identical `ffmpeg_<version>.orig.tar.xz` from deb.debian.org; its URL follows `FFMPEG_VERSION` and the same sha256 applies. The fallback is best effort: Debian's pool keeps only the current version of each release line, so it 404s once Debian moves past the pin.
- **CLI language:** `kronaut` speaks English, Slovak or Czech.
  - It picks the first of `LC_ALL`, `LC_MESSAGES` and `LANG` that is set and non-empty, and uses its language part (`sk_SK.UTF-8` → `sk`). Anything else, `C` or `POSIX` included, gives English. The compose `cli` service passes the host's `LC_ALL`, `LC_MESSAGES` and `LANG` through.
  - Translated: the usage text, errors, prompts and confirmations. Never translated: command and flag names, ids, key ids, file paths, machine-readable output and the pino logs.
  - A `ConfigError` gets a translated prefix, while its detail stays English, because the server logs share it.
  - Strings live in `packages/i18n/messages/cli/{en,sk,cs}.json`, a Paraglide project of its own, so they never reach the web bundle.
- **Backups**
  - **Self-host:** `kronaut export` runs nightly. It produces a `pg_dump` plus media, age-encrypted, kept as 7 daily + 4 weekly copies (RPO 24 h). The KEK is exported separately. Import is CLI-only and has a zip-slip test.
    - **Manual:** `kronaut export --out <file>` and `kronaut import <file> --identity <file>`. `kronaut backup run --dir <dir>` makes one archive in `<dir>`, rotates, and prints its path.
    - **Nightly:** the compose service `backup` runs `kronaut backup schedule --dir /backup` with the same image as `cli`. It is the only long-running container that holds the migration credentials (`migration_database_url`, plus `backup_recipient`); it mounts the data volume read-only and the host backup dir at `/backup`, and sits only on the `db` network.
      - **Time:** `KRONAUT_BACKUP_TIME` (`HH:MM`, default `03:30`) in `KRONAUT_BACKUP_TIMEZONE` (IANA, default `UTC`), computed from local wall time with Temporal. A time in a DST gap or overlap resolves with `disambiguation: 'compatible'`, so it runs once per day. An invalid time or zone stops the service at startup.
      - **Catch-up:** at startup, if the newest archive in the dir is older than 24 h, or there is none, a backup runs at once.
      - **Archives:** `kronaut-<UTC YYYYMMDDTHHMMSSZ>.age`, written to `<name>.partial` and then linked into place by the export.
      - **Failures:** a failed run is logged at error level without secrets, retried after 1 h at most twice, then the service waits for the next scheduled time. A missing or empty recipient logs one error per scheduled time and the service keeps waiting instead of exiting. `SIGTERM` lets a run in progress finish, or its `.partial` file is removed.
      - **Status:** after each attempt, `<dir>/last-backup.json` is replaced atomically with `{ ok, at, file?, error? }`. `error` is the error's code or message only.
    - **Rotation (7 + 4):** after a successful export only (a failed run deletes nothing), over file names only. It keeps the newest archive of each of the 7 most recent UTC days that have one, plus the newest archive from each of the next 4 older ISO weeks (UTC) not already covered, so nightly runs reach back about 4 weeks and extra runs on one day never push out older days. It deletes the other archives and `.partial` files older than 24 h. Before each export and when the schedule starts, it also removes `.kronaut-export-*` work dirs with nothing in them changed for 1 h, because an export killed before its cleanup leaves a plaintext `pg_dump` there. It skips this while any `.partial` file changed in the last hour, since another export is then still writing. A cleanup error is logged and never blocks the backup. Files that don't match `kronaut-<timestamp>.age` are never touched.
    - **Off-host copy:** the archives stay on the host. Copy them off the host yourself (for example with rsync or a cloud sync job); a host loss takes the local copies with it.
    - **Archive:** one age stream, encrypted to the X25519 recipient in `KRONAUT_BACKUP_RECIPIENT` (`age1…`). No passphrase mode, and the host that exports never holds the identity. Inside is a plain tar, so `age -d … | tar x` works for manual recovery. It holds `db.dump`, then `media/<storage key>` for each file, then `manifest.json` last, so the media counts are known without holding files open.
    - **Manifest:** format version, creation time, the dump's schema version, the `kek_version`s in use and media counts. It holds no secrets.
    - **Database:** export refuses an instance that has never started (no `instance_state` row), since import must be able to quarantine it. `pg_dump -Fc` runs as the migration role (`KRONAUT_MIGRATION_DATABASE_URL`), which owns the tables and so is not filtered by RLS. `pg_dump`, `pg_restore` and `psql` must be major version 17; the CLI checks this.
    - **Media:** the dump is taken first, then the media directory is copied, skipping the temp dir. Files are opened one at a time. A file that vanishes before it is opened is skipped and counted in the manifest; extra files are harmless.
    - **Not in the archive:** KEKs and `KRONAUT_SECRET`. Back up `secrets/` separately. Import refuses before restoring anything if the keyring lacks a `kek_version` named in the manifest.
    - **Import:**
      - Only into an empty database (no tables in `public`) and an empty media dir; there is no `--force`.
      - It creates the `kronaut_app` and `kronaut_operator` roles if missing, then pipes `pg_restore --no-owner -f -` into `psql -v ON_ERROR_STOP=1` as the migration role, wrapped in an explicit `BEGIN` … `SELECT public.instance_mark_restored(); DELETE FROM public.sessions; COMMIT;`. `COMMIT` is sent only after `pg_restore` exits cleanly; `psql --single-transaction` is not used because it commits whenever its input ends, even early. The restore and the quarantine commit together or not at all, so no connection ever sees the restored data unquarantined or an old session alive.
      - Tar entries are whitelisted: exactly `db.dump` first, `media/<valid storage key>` entries, and `manifest.json` last, as regular files only. Anything else aborts the import (the zip-slip test).
      - The archive is opened once, and both passes (validate, then restore) read that same open file. If its size or timestamps change between passes, the import stops.
      - Media is written after the database commits, and the CLI prints the restore epoch and the `kronaut release` step.
  - **Hosted:** PITR for 7 days, plus daily dumps kept 30 days off-region.
  - Every restore enters restore quarantine (ADR-0020), and the restore test in CI goes through quarantine as well.
  - `kronaut restore-complete` calls `instance_mark_restored()` and `kronaut release` calls `instance_release()`. Both run as `kronaut_operator` (ADR-0056); the app itself can only pause.
    - Both restores end every session. On a database restored to before `0059_second_factor_recovery`, `restore-complete` pauses publishing and then fails, because that schema can't end the sessions: run `kronaut migrate`, then `kronaut restore-complete` again, before the app starts.
    - A restore brings back second factors, used recovery codes and passwords as they were. Ask people to check their second factor and to change a password that leaked since.
- **Network app setup (ADR-0073):** the console steps, callback URLs, scopes and caveats for each network are in the in-app guide under Settings → System → Network apps, shown to the emails in `KRONAUT_INSTANCE_ADMINS`. Every `kronaut provider-app register …` command except Bluesky's runs as `kronaut_operator` with the KEKs, reads its secrets from stdin (never argv or env), seals them and prints the app id; it refuses while an active app of that provider is registered (workspace apps don't count). Bluesky's reads no secret, needs no KEKs and refuses while any Bluesky server app exists, whatever its status (see below). The bullets below keep only what the operator needs beyond the guide.
- **Bluesky app setup (ADR-0050)**: every command runs as `kronaut_operator` (`KRONAUT_OPERATOR_DATABASE_URL`); `key create` also needs the KEKs.
  - `kronaut provider-app register bluesky` registers the app with `client_id` = `<KRONAUT_PUBLIC_URL>/oauth/bluesky/oauth-client-metadata.json` and prints its id.
  - `kronaut provider-app key create <app-id>` adds a `next` key and prints its `kid`; `kronaut provider-app key activate <app-id> <kid>` makes it `active`. `key list <app-id>` shows each `kid`, its status and creation time.
  - **Rotation:** `key create`, then wait for metadata caches to pick up the new key, then `key activate`; the old key becomes `retiring` and keeps signing refreshes for the sessions bound to it. `key delete <app-id> <kid>` removes a `next` or `retiring` key, and the database refuses while any credential is still bound to it. Bound sessions end when their users reconnect or are disconnected.
- **Upgrading to analytics insights:** Kronaut requests `instagram_business_manage_insights`, `threads_manage_insights` and `read_insights` on every Meta connect. Add them to the Meta app's use cases before upgrading, or Meta's login dialog may reject the connect. Channels connected before keep working without insights until they are reconnected.
- **Instagram app setup (ADR-0053)**: Instagram Login on `graph.instagram.com`.
  - The deauthorize and data deletion URLs the guide names are `/v1/meta/instagram/deauthorize` and `/v1/meta/instagram/deletion` (ADR-0057).
- **Threads app setup (ADR-0053)**: Threads API on `graph.threads.com`. Text, single-image and carousel (2–20 images) posts; no video yet.
  - `threads_manage_replies` drives reply chains and `threads_manage_insights` analytics; Threads Testers need no App Review, anyone else does.
  - Tokens last 60 days. The `credential_refresh` job renews each one in its last 7 days.
- **Facebook app setup (ADR-0053)**: Facebook Login and the Pages API on `graph.facebook.com` (v26.0). Pages can publish text posts (links go in the text) and posts with 1–10 JPEG or PNG images. Video and alt text aren't supported yet.
  - `pages_manage_engagement` drives the first comment and `read_insights` analytics.
  - One login connects every ticked Page the person can create content on, each with its own Page token. Kronaut keeps no user token. Page tokens have no refresh; when one stops working, the channel needs reconnecting.
- **LinkedIn app setup (ADR-0053)**: "Sign In with LinkedIn using OpenID Connect" plus "Share on LinkedIn", both self-serve, posting as the member's personal profile through `api.linkedin.com/rest` (`Linkedin-Version: 202610`, which sunsets 2027-10-15). Text posts, 1 image or 2–20 JPEG or PNG images with optional alt text; no Pages, video or link cards yet.
  - Self-serve apps get no refresh tokens: an access token lasts 60 days, the channel gets the expiring notice 7 days ahead, and the member must reconnect.
  - LinkedIn gives a self-serve app no way to read posts back, so `verify.mode` is `none`: an ambiguous send (timeout, 5xx, a 201 without `x-restli-id`) goes to `unconfirmed` and is never sent again automatically.
- **Pinterest app setup (ADR-0063)**: API v5 on `api.pinterest.com`; video uploads go to `pinterest-media-upload.s3-accelerate.amazonaws.com`. One account is one channel; each post is one Pin on a board picked in the composer: one JPEG or PNG image, a carousel of 2–5 images, or one MP4 video.
  - The Pinterest app id is digits.
  - Access tokens last 30 days; each refresh rotates the 60-day refresh token. The connect stores the account's public boards (at most 500); a board created later appears after a reconnect.
  - Apps registered on or after 2026-09-14 may be refused for non-business accounts (403 `PINNER_DATA_ACCESS_DENIED` → `business_account_required`).
- **X app setup**: provider id `x_com`, API v2 on `api.x.com`; consent on `x.com`. One X account is one channel; each post is text and up to 4 JPEG, PNG or WebP images (5 MB each, alt text up to 1,000 characters) or one MP4 video (up to 20 minutes), and a chain item is a reply. No GIF, poll or quote post yet.
  - Consent uses PKCE (S256); a grant missing one of the requested scopes fails the connect (`scope_missing`).
  - Alternatively, or as well, each workspace may register its own X app under Settings → Own apps in the web app, or through `POST /v1/workspaces/:workspaceId/provider-apps` (owner or admin, never an API key; ADR-0067), so that workspace pays X for its own usage. Connect start uses the workspace's live app: an active one connects, a misconfigured one fails with `app_config`. Only a workspace without a live app falls back to the single active instance app, else the connect fails with `app_config`. Registering a client id the workspace disabled earlier reactivates that app. Register no instance X app to make X workspace-only. A workspace app that X refuses is marked `misconfigured` in that workspace only.
  - Access tokens last 2 hours; Kronaut stores whichever refresh token each refresh returns. Disconnecting revokes the refresh token, then the access token.
  - The API is paid per use from the app's credit balance: $0.015 per post, $0.20 for a post with a URL (2026-11-23). At zero credits X blocks every request of the app: Kronaut maps 402, or a 403 that mentions credits, to permanent `credits_depleted`: each X post fails with a message to buy credits and send it again. The app is never flagged, so posting resumes as soon as credits are bought. Analytics reads are billed too ($0.005 per post read, $0.010 per user read): X posts are read 1, 7 and 29 days after publishing and follower counts weekly, and at zero credits the reads wait 24 h instead of ending (ADR-0068).
- **Discord bot setup (ADR-0061, ADR-0062)**: `discord_bot` posts as one bot for the whole instance.
  - Its register command reads the client secret and then the bot token from stdin, one per line, and seals each with its own DEK. Keep the token out of shell history.
  - A rejected bot token (401) is `app_config`: the `discord_bot` app is marked misconfigured with one app incident, and no channel is flagged.
- **Notification email (SMTP)**: optional. With `KRONAUT_SMTP_HOST` unset, nothing is emailed and the `notification_email` job is not registered.
  - `KRONAUT_SMTP_HOST` (for example `smtp.example.com`) and `KRONAUT_SMTP_PORT` (default 587).
  - `KRONAUT_SMTP_USER` and `KRONAUT_SMTP_PASSWORD` or `KRONAUT_SMTP_PASSWORD_FILE`: optional, but each needs the other. An empty password file counts as no password.
  - **Compose:** the password is the `smtp_password` secret. `init-secrets.sh` creates it empty, so the stack starts without SMTP. To set it, replace the file and rerun the script to restore its owner and mode: `rm -f secrets/smtp_password && (umask 077; printf '%s' "$PW" > secrets/smtp_password) && sh infra/compose/init-secrets.sh`.
  - `KRONAUT_SMTP_FROM`: the sender address, required once the host is set.
  - `KRONAUT_SMTP_TLS`: `starttls` (required STARTTLS, the default), `tls` (implicit TLS, the default on port 465) or `none` (a local relay only). Certificates are always verified.
  - Every minute the worker emails each in-app notification from the last day to its recipient, in their UI language, as plain text. Delivery is at most once and best effort; the in-app notification stays the source of truth.
  - **Account notices (`security_notice`, queue `security-notice`):** the worker also emails a person whose password was changed or reset, who had five wrong sign-in codes in a row, or whose sign-in codes were switched off ([Security](06-security.md)). A temporary mail error is tried up to 10 times over about 3.5 hours; a crash right after the send can send it twice. While publishing is paused the notice waits, 15 minutes at a time. It is dropped 24 hours after the event. A refused recipient, a last failed attempt and a dropped notice each log a warning with the user id only. Without SMTP the job ends without sending or a warning.
- **Meta data deletion and deauthorize (ADR-0057)**
  - Meta posts a `signed_request` to `/v1/meta/<provider>/deletion` or `/deauthorize`. Kronaut verifies it with that provider's app secret, answers with a status URL and a confirmation code, and the `meta_lifecycle` job does the work.
  - **Deletion:** in every workspace, the matching channels are disconnected, their tokens are deleted at once and their name, handle and profile URL are wiped. Posts stay.
  - **Deauthorize:** the matching active channels go to needs-reauth with the `auth_revoked` incident, and their tokens are deleted.
  - **Status:** `GET /v1/meta/deletion/<code>` shows the status as plain text. Rows are kept 180 days after completion; a request still incomplete after 30 days is purged with its raw id.
  - **Upgrade:** Facebook channels connected before this release need one reconnect to be matched.
- **Media GC (`media_gc`, hourly at :23)**: takes up to 500 candidates from `sweep_media_gc`, expired uploads first. An upload still unfinished 24 h after it started is deleted together with its staged parts under `<data>/media/.staging/<key>/`; that directory also holds `.incoming/`, where a part is written before it is checked. It also deletes files in `.incoming/` older than 1 h. It rejects a lost video (below) and purges a deleted asset's files once nothing references them; any other candidate is counted as skipped. It then takes up to 500 media imports from `sweep_media_imports` (ADR-0093): it fails one still pending after 7 d or still fetching 24 h after its last update as `stalled`, and deletes one that ended over 7 d ago.
- **Video conversion (`media_process`, queue `media`)**: the worker converts each completed upload to its master and poster, one job at a time across the instance, retrying up to 3 times. It needs `ffmpeg` and `ffprobe` on the `PATH` (the Docker image ships them under `/opt/ffmpeg`); when they are missing it logs an error and the video stays `processing` until the retries run out.
- **Link imports (`media_import`, queue `media-import`)**: the worker downloads each file one at a time across the instance, up to 10 minutes each.
- **Worker slots:** the worker runs 4 jobs at once. The named queues `media`, `media-import`, `rss`, `short-links` and `security-notice` each run one job at a time, so none of them takes more than one slot from publishing and cron tasks. A cron task that is still running skips its next tick. Publishing and cron tasks use no named queue, so a locked queue holds back only its own jobs.
- **Dead job workers:** graphile keeps a killed worker's jobs and queues locked for 4 h, so every worker releases them sooner with `force_unlock_workers`, at startup and every 30 s.
  - **Who is dead:** each worker process stores its graphile pool id, which is what graphile 0.18 locks under, and a random session id in `worker_heartbeats`. Its graphile connections carry that session as `application_name`. A worker counts as dead only with no connection left and no heartbeat for 2 min, and only for a worker that can see its own session in `pg_stat_activity`. A pooler that drops `application_name` hides a live worker's connection too, so such a worker releases nothing, publishes no session for its peers to judge, logs a warning at startup and leaves locks to graphile's 4 h. A stalled worker keeps its connection. After a Postgres restart or a lost connection, a worker first has to see its own session for 2 min, so the others have time to return. A stopping worker keeps beating until its runner has stopped, since it may close its connections earlier.
  - **Same worker id:** a restarted container usually keeps its id, so the new process releases the previous process's locks at once if that session is gone. Only the connection decides here, so set `KRONAUT_WORKER_ID` to a value unique per process, or leave it unset.
  - **What runs again:** an unlocked job with attempts left runs at once. Jobs with `max_attempts: 1`, such as publishing, stay spent, so an unlock never re-sends a post.
  - **Clean stop:** a stopping worker clears its session after its runner has stopped, so a normal deploy releases nothing and logs no warning.
  - **Lost video:** a worker killed on a conversion's last attempt leaves the video `processing`. Media GC rejects it as `video_unreadable` an hour after it was queued, once no job for it is left, and removes its staged parts.
  - **Left to graphile's 4 h:** a kill in the moment between a worker starting and registering its pool id, a previous process whose connection is still open when the same id restarts, and every case while workers can't see their own session.
- **Webhooks (`webhook_delivery`, every minute; ADR-0069)**: sends up to 200 due deliveries per run, 8 at a time, each with a 15 s timeout, and nothing while publishing is paused. Receivers must answer 2xx; failures retry over about 28 hours, and an endpoint that fails for 5 days is disabled. Endpoint URLs must be `https` on port 443 and resolve to public addresses: a receiver on a private network can't be reached. `webhook_retention` (daily at 03:47) deletes webhook events and their deliveries after 30 days.
- **MCP for agents:** point an MCP client at `<KRONAUT_PUBLIC_URL>/v1/workspaces/<workspace id>/mcp` (Streamable HTTP) with an API key as `Authorization: Bearer kro_…`, or let a client that supports MCP OAuth sign in: it finds the consent page through the 401's `resource_metadata`, and a workspace owner or admin allows it there (ADR-0088). The key needs `posts:read` to connect, and the tools it sees follow its other scopes and its sponsor's role ([Security](06-security.md#agents--ai-adr-0012-adr-0030-adr-0039)). MCP answers only on the host of `KRONAUT_PUBLIC_URL`: a LAN address, a Tailscale name or `localhost` gets 403, so clients on the LAN use the public URL too. Behind Cloudflare Access the client also needs a service token (`CF-Access-Client-Id` and `CF-Access-Client-Secret` headers, with a Service Auth policy on the app application; [self-hosting guide](../guides/self-hosting.md#machine-access-scripts-and-mcp-clients)). With `ACCESS_EXEMPT_AGENT_AUTH` off, a bypass rule for `/v1/workspaces/*/mcp` doesn't work: Kronaut's own Access check doesn't exempt MCP, so a bypassed request arrives without an assertion and gets 403. ADR-0072's bypass option is superseded: [ADR-0088](../adr/0088-oauth-sign-in-for-mcp-clients.md) adds the opt-in `ACCESS_EXEMPT_AGENT_AUTH=true` (off by default, valid only with `ACCESS_AUD`), which lets the server's own Access check skip `POST /v1/workspaces/*/mcp` from a request without an assertion, the agent-auth token, register and revoke routes and both `/.well-known` documents. A request that carries an assertion still has it checked. The consent page `/agent-auth/authorize`, its request and submit routes and Connected agents always stay behind Access. There are no sessions to keep: any replica answers any request. Each MCP request takes one token from the key's rate limit and each route a tool runs one more. A proxy in front of the app must pass the public `Host` on, or MCP answers 403 (ADR-0072). Each tool call logs one `mcp tool call` line with the tool and grant id.
- **Agent sign-in (`oauth_grant_sweep`, daily at 04:13; ADR-0088)**: per workspace via `sweep_workspaces`, revokes `oauth` grants whose refresh family is spent, revoked or expired (30 days after last use, 365 after consent), with reason `family_expired` and audit surface `worker`. The output counts workspaces, revoked grants and failed workspaces. A chat app connects at `/agent-auth/authorize`; a metadata-document client is fetched from its own host on port 443, so an instance whose egress is firewalled needs outbound HTTPS for it.
- **Retention (daily purge job)**: tenant tables are purged per workspace via `sweep_workspaces` (`idempotency_retention`, daily at 03:33, deletes expired idempotency keys 10,000 at a time); global tables, plus the short-lived `oauth_codes` (ADR-0092), by the `instance_retention` cron task (daily at 03:29), which calls `purge_instance_retention` with at most 10,000 rows per table per call until nothing is left, up to 100 calls a run; hitting that cap fails the run. `maintain_audit_partitions` keeps audit partitions two months ahead, drops partitions past 400 d and nulls audit PII at 90 d; a non-zero default-partition count is an alert (ADR-0045).

  | Data | Kept for |
  |---|---|
  | `audit_events` + `security_events` | 400 d |
  | `publish_attempts` | 180 d |
  | webhook events + deliveries | 30 d |
  | notifications | 90 d |
  | credentials of disconnected channels | 30 d |
  | channel data of a provider with `dataRetention` (YouTube, Pinterest and X: 7 d after disconnect, 30 d after `needs_reauth`; ADR-0060) | see the manifest |
  | idempotency keys | 24 h (7 d for MCP) |
  | soft-deleted posts | 30 d |
  | `ip_prefix` / `ua_hash` | nulled at 90 d |
  | `deletion_receipts` | forever |
  | expired `sessions`, expired `ephemeral_kv` | purged daily |
  | `inbound_events` | 30 d |
  | `cron_runs` | 90 d |
  | `worker_heartbeats` | 7 d |
  | `rate_buckets` | 30 d idle, unless blocked |

- **GDPR.** Workspace export, user erasure and workspace deletion are designed, not built yet (#358); only their columns and the `deletion_receipts` table exist.
  - Workspace export is an async zip.
  - User erasure nulls the PII on `users`; audit rows keep the bare uuid.
  - Hosted workspace deletion has a 7-day grace period, then a cascade, then a `deletion_receipts` row.
  - A disconnected account → its destinations go to `blocked/account_disconnected`, its token is revoked at networks that support it (Mastodon, YouTube, X; Discord deletes its webhook; the Discord bot stays in the server until its admins remove it), and credentials are purged after 30 d.
  - A provider whose manifest sets `dataRetention` (YouTube, Pinterest, X) goes further (ADR-0060): the daily `credential_retention` task purges a channel `disconnected` longer than `disconnectedDays` or `needs_reauth` longer than `lapsedDays` (`disconnectedDays` when the reason is `grant_revoked`: a sibling channel of a revoked shared grant), each minus a 2-day margin so a missed daily run still lands inside the policy deadline. The purge deletes its credentials, wipes its name, handle, profile URL and subject id, deletes its `account_daily_metrics` and the `post_metric_snapshots` and `destination_metric_pulls` of its destinations, and writes one `channel.data_purged` audit event. Posts and destinations, with their remote ids and permalinks, stay. The run summary counts `purgedAccounts`; reconnecting refills the name and handle.
- **Migrations (ADR-0024)**
  - Changes follow expand → deploy → contract.
  - The migrator enforces `lock_timeout=3s`, `CREATE INDEX CONCURRENTLY` and `NOT VALID` + `VALIDATE`.
  - Each migration is tested against the previous release's data.
  - After the Kronaut migrations, the migration role installs or upgrades the `graphile_worker` schema and re-applies the app role's grants on it (ADR-0046).
- **SLOs**
  - ≥ 99.5% of auto destinations are published ≤ 60 s after `scheduled_at` (provider 5xx excluded).
  - **0 duplicates**: any duplicate is a P1.
  - Unconfirmed destinations stay below 0.5%.
  - The admin page shows all three, computed from `publish_attempts`.
  - A duplicate is an auto destination with two `ok` publish attempts for the same `item_position`. That is a lower bound: a send the provider never confirmed cannot be counted.
- **Jobs admin page** (`/settings/system`)
  - **Who can see it:** a signed-in user whose email is listed in `KRONAUT_INSTANCE_ADMINS` (comma-separated) and who is an owner or admin of the workspace (action `instance:read`).
    - Unset means nobody, so the page is off by default. A workspace owner on a shared instance never sees other tenants' data unless the operator lists them.
    - A grant, an API key or MCP can never get it. It is session-only. `GET /v1/me` reports `instanceAdmin`, so the UI shows the tab only then.
    - The page is instance-wide, so in `MODE=saas` (Phase 3) the entitlements module turns it off; hosted operators use OTel and the status page.
  - **SLOs**, over the last 24 h and the last 7 days, from `slo_publish_stats` (aggregates only, never ids):
    - on-time %, with provider 5xx excluded;
    - duplicates;
    - unconfirmed %.
    - Each value turns red when it misses its target.
  - **Cron:** the last `cron_runs` row per task, with its start, duration and outcome. The detail is shown only for a failed run.
    - A task whose last run is older than twice its interval counts as stale.
  - **Incidents:** open `provider_app_incidents`, plus those resolved in the last 7 days, with provider, kind, first and last seen, and occurrences.
  - **Provider API versions:** each manifest's pinned `apiVersion` with its `sunsetOn`.
    - It warns at ≤ 90 days and is critical at ≤ 30 days or after the sunset.
- **API version sunset alarm**
  - The daily `api_version_sunset` cron task checks every manifest's `apiVersion.sunsetOn`.
  - A version ≤ 90 days from its sunset is logged at warn level, ≤ 30 days or past it at error level. The run's detail lists them.
  - The fix is always a release that bumps the version, so the alarm targets the operator who has to upgrade, and the maintainers through the page.
- **Health**
  - `/healthz` reports the process; `/readyz` reports the DB and `worker_heartbeats`.
  - Cron health stays out of `/readyz`: a failed maintenance run does not stop the API from serving requests, and a red probe would take the whole instance out of rotation. A failed run is logged at error level, and the admin page shows the last `cron_runs` row per task.
  - Instance-level incidents (`provider_app_incidents`) appear on the admin page; hosted also gets a status page (Phase 3).
- **Rate limits for our own API:** per-grant and per-IP buckets in the same `rate_buckets` table. Redis is not used.
  - An API key gets 300 requests a minute unless its `rate_limit_per_min` says otherwise; each client address gets 30 a minute per route family: `auth` (login, its code step, password set), `oauth` (callback, provider documents), `meta` (the Meta callbacks), `public` (anything else). `/healthz`, `/readyz` and signed-in sessions aren't limited. Beyond a limit the API answers `429 rate_limited` with `Retry-After` (ADR-0070).
  - The client address comes from `CF-Connecting-IP` only when `ACCESS_AUD` is set, because Cloudflare Tunnel is then the only way in. Without the Access gate it is the socket address, and only when that address is public. Behind a proxy (cloudflared without Access, any reverse proxy) the socket address is private, so public routes get **no per-IP limit**, and the app logs `per-IP rate limits are off behind a proxy until ACCESS_AUD is set` at startup. Set `ACCESS_AUD` to turn them on. `X-Forwarded-For` is never read.
  - Sign-in also counts wrong passwords per account ([Security](06-security.md#machine-access-adr-0013-adr-0014-adr-0027)). A person who gets "Too many attempts" waits at most a minute; there is nothing to unlock. This count works behind a proxy too, but only `ACCESS_AUD` lets it tell a guesser from the account's owner.
  - Wrong codes of a second factor count per account as well. After 100 in a row that kind of code is switched off until the person signs in with the other kind.
- **Second factors (ADR-0098)**
  - **Lost phone and recovery codes:** `kronaut user clear-second-factor <email>`. If it says that someone has been guessing, run `kronaut user reset-password <email>`, wait until the person has set a new password, then run it again. Check that the request really comes from that person first: afterwards the password alone opens the account.
  - **Who still lacks one:** `kronaut user second-factor-missing` prints one address per line. An address in `KRONAUT_INSTANCE_ADMINS` without an account goes to stderr.
  - **Going back to a version before `0058_second_factor`:** it refuses to sign in anyone with an authenticator app. While the newer version is still installed, list those people and clear each one:

    ```sh
    docker compose exec postgres psql -U kronaut -d kronaut -At -c "SELECT email FROM users WHERE totp_secret_ciphertext IS NOT NULL ORDER BY email"
    ```
