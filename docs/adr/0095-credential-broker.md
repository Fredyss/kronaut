# ADR-0095: A credential broker holds every sealed secret

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0021](0021-credential-envelope-encryption.md): who holds the KEK.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md) and [ADR-0094](0094-provider-apps-workspace-column-grants.md): the app role's grants on sealed and destination columns, and the broker role's sweep functions.
  - [ADR-0008](0008-write-ahead-public-send-marker.md): the write-ahead marker is kept by the broker.
  - [ADR-0009](0009-token-refresh-lease.md): the refresh lease is taken by the broker.
  - [ADR-0031](0031-outgoing-webhooks.md) and [ADR-0069](0069-outgoing-webhook-delivery.md): webhook signing.
  - [ADR-0047](0047-bluesky-client-signing-keys.md) and [ADR-0050](0050-bluesky-client-signing-keys-revised.md): signing-key reads.
  - [ADR-0049](0049-oauth-channel-connect-flow.md): a connect's pending state lives in a broker table sealed under the KEK, no longer in `ephemeral_kv` under `oauth-pending/v1`.
  - [ADR-0051](0051-per-instance-oauth-apps.md), [ADR-0067](0067-workspace-provider-apps.md) and [ADR-0075](0075-telegram-workspace-bot.md): the broker, not the app role, registers apps and writes their secrets.
  - [ADR-0053](0053-multi-account-channel-connect.md): the broker keeps a connect's pending state.
  - [ADR-0057](0057-meta-data-deletion-and-deauthorize-callbacks.md): signed-request checks.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): the swap at the first claim.
  - [ADR-0061](0061-instance-bot-token.md): bot-token use.
  - [ADR-0062](0062-kronaut-picker-for-providers-without-one.md): the picker's confirm writes a broker-only column, so it runs in the broker. Its candidates may now carry tokens, sealed under the KEK.
  - [ADR-0078](0078-egress-is-the-only-network-path.md): the broker sends through `packages/egress` on an egress network of its own.
- **Enforced by:** nothing yet. Planned:
  - a `tools/lint` rule that only the broker and the break-glass CLI import `@kronaut/credentials`;
  - TEN-04 in `packages/db/test/privileges.sql`, showing that `kronaut_app` can't read a sealed column or a broker-only table, can't write a destination or control column, and can't read or write the break-glass request table;
  - a compose lint that only the broker and `cli` services mount a `kek_*` secret or the broker's database login, that the owner login (`migration_database_url`) is never mounted into `app` or the broker, that only `cli` mounts the operator login (`operator_database_url`), that only the broker mounts its mail login, that only `app` and the broker mount the socket volume, and that `cloudflared` shares a network with the broker's public listener only;
  - the secret canary, run across the broker's answers.

## Decision

**Goal:** a fully compromised app process can't read any stored secret, or send one anywhere but where it was meant to go. It can only ask for actions it could already take, and [ADR-0096](0096-signed-publishing.md) limits what it may publish.

**Where the broker runs**

- **The broker is a separate process in its own container.** It runs from the same image under its own server role, and is the sixth long-running container of the self-hosted stack (after `app`, `media`, `postgres`, `cloudflared` and `backup`).
  - **The app's calls arrive on a Unix socket,** on a volume that only `app` and the broker mount. No network address serves them, so neither `cloudflared` nor `media` can reach them. The broker reaches the internet on its own egress network, which no other service joins.
  - **A separate public listener,** on its own port and on the only network the broker shares with `cloudflared`, serves two pages of ADR-0096 and nothing else:
    - the withdraw links of its security notices, which can only withdraw a pending change, so a person can act on a warning even while the app is compromised;
    - the break-glass enrolment page, which enrols a passkey only for a pending break-glass request, through the one-time link the broker mailed for it.

    Neither page publishes or reads a secret. Since the app's calls arrive only on the socket, no tunnel setting, path trick or bind address reaches any other broker action from the internet.
- **Only the broker holds a KEK at runtime.** `KRONAUT_KEK_<v>` is mounted into the broker container, and into the break-glass `cli` container, which an operator with shell access runs one command at a time. It is never mounted into `app` or `media`. ADR-0021's envelope (per-row DEK, AES-256-GCM, AAD, re-wrap on rotation) is unchanged.

**What only the broker reads or writes**

- **Sealed columns:** only the broker's database role, and `kronaut_operator` for the CLI's app registration (ADR-0056, ADR-0061), reads or writes a sealed column. The owner login that `migrate`, `backup` and `cli` use is outside column grants; it is never mounted into `app` or the broker. Today these are the ciphertext, nonce, wrapped-DEK and KEK-version columns of:
  - `account_credentials`;
  - `provider_apps` (client secret, bot token);
  - `provider_app_keys`;
  - `webhook_endpoints` (current and previous secret);
  - `link_shorteners`;
  - `users` (TOTP).
- **Destination and control columns are guarded like sealed ones.** A column that chooses which host, app, account or key a secret is used with, or that guards a broker mechanism, is written only by the broker (and by `kronaut_operator` where it registers apps). Otherwise the app could point a secret at a host it controls, or undo a guard. Today these are:
  - `social_accounts.provider_app_id`;
  - `account_credentials.social_account_id` and `client_key_id`;
  - `account_credentials.refresh_lease_until` and `refresh_lease_owner` (ADR-0009);
  - `provider_apps.instance_host`;
  - `link_shorteners.base_url`;
  - `users.totp_last_step`, the replay guard for TOTP checks.

  A connect, an app registration or a shortener's setup therefore runs in the broker.
- **A changed destination drops every secret it guards.** When a destination column changes, the stored secrets used with it go, or the person enters new ones in the same request. The broker never uses a stored secret with a new destination. ADR-0021's AAD binds neither an app nor a host, so this rule is what holds:
  - a new `link_shorteners.base_url` drops that shortener's key; today's shortener update, which keeps the key when only the address changes, goes;
  - a new `social_accounts.provider_app_id` drops that account's `account_credentials`, and the channel reconnects;
  - a new `provider_apps.instance_host` drops the app's own secrets and the credentials of every account under the app, and those channels reconnect.
- **A connect's pending state is the broker's.** The broker keeps it, from the connect's start to its finish, together with the channel picker's candidates (ADR-0062), in a table that only it reads and writes. The pending state holds the PKCE verifier, the token endpoint, the server and app the token will be used with, and any proof-of-possession key; the candidates may hold the tokens of each account. Their secret parts are sealed under the KEK. The app reads the candidates' display fields through a broker action, never the table. If the app held that state, it could swap the server while a person connects. A new sealed, destination or control column, or a new table of this kind, gets the same grants.
- **The app sees only that a secret is set.** It reads a plain flag that only the broker writes, beside each sealed value (for example, that TOTP is enrolled or that a previous webhook secret is still valid). The broker clears expired previous webhook secrets in its own sweep.
- **Only the broker clears a sealed value,** together with its flag, even where no secret is used: turning TOTP off, an admin resetting a member's TOTP, removing a webhook secret, and erasing a user, whose row stays (`erased_at`) and so keeps no sealed TOTP seed.
- **The broker role is bound by `tenant_isolation` like `kronaut_app`,** never `BYPASSRLS`. Its cross-tenant work goes through named `SECURITY DEFINER` sweep functions (ADR-0056): the credential refresh sweep (`sweep_expiring_credentials`, granted to the broker instead of the app) and a new one for expired previous webhook secrets.
- **The app keeps its access to every other column of these tables.**
- **The break-glass request table (ADR-0096):** only the owner login writes a request into it, from the `cli` container, and the broker reads it and records each outcome. `kronaut_app` can't read or write it. The `cli` container mounts no socket volume, so this table is its only path to the broker.

**What runs in the broker**

- **Every use of a sealed secret runs in the broker:**
  - provider steps: connect start and exchange, refresh, publish, analytics, comments, revoke, live options, the channel picker and live checks;
  - shortener calls;
  - signing outgoing webhooks, with a timestamp the broker sets from its own clock;
  - checking Meta's signed requests;
  - checking TOTP codes.

  The app names an action and sends typed inputs, and the broker runs the provider code itself.
- **Signing a provider-app client assertion is internal to the broker,** never an action the app can ask for.
- **No answer carries** a plaintext secret, a sealed value, or a provider response that holds one.
- **One exception:** a secret made for a person to copy once, such as a new webhook secret or a TOTP seed, is generated in the broker and returned once, the way an API key is shown once today.
- **A step whose effect is `public` is built by the broker** from the destination's frozen content in the database, and sent only when ADR-0096 allows it.
  - The broker keeps ADR-0008's write-ahead marker itself, in a table only it writes.
  - Once a send of a step may have reached the provider, it refuses that step again, so the app can't make it repeat a post.
  - A step refused or failed before any request left stays retryable.
  - Three documented re-sends stay possible:
    - a send again after `unconfirmed`, on a person's new sign-off (ADR-0096);
    - a retry after the verifier finds the post absent, on the broker's own check with the provider, never on the app's word;
    - a retry after a `transient` or `rate_limited` answer the broker itself received from the provider, as the pipeline allows it.
  - The event × outcome table for this belongs in the build spec.
- **Short links (ADR-0058) are swapped in by the broker at the first claim,** since the shortener key is a sealed secret.

**Out of scope** (these stay in the app)
- **Kept as before:**
  - `KRONAUT_SECRET` and its purpose keys, except `oauth-pending/v1`, whose state the broker now keeps;
  - session, API-key, review and reset tokens;
  - the SMTP password for ordinary mail. The broker gets its own mail login for security notices (ADR-0096), never the app's login or mail account, and sends them to addresses from signed signer entries, so the app can neither suppress nor redirect them.
- **Why these may stay:**
  - The tokens are stored only as HMACs or as random lookups, so the database holds no plaintext of them to steal.
  - The SMTP password is a deployment secret of the operator, not a secret a workspace entrusted to Kronaut.

**What it doesn't cover**
- **Secrets a person types in while the app is compromised:** a workspace app's client secret, a bot token or a shortener key passes through the app on its way to the broker.
- **One-time secrets the broker makes while the app is compromised:** a new webhook secret or a TOTP seed is returned through the app, so recovery means rotating webhook secrets and enrolling TOTP again.
- **Outgoing webhooks:** the broker signs the payload the app hands it, so while the app is compromised it can sign forged events to the workspace's own endpoints. Because the broker sets the timestamp, these events go stale as usual after recovery. It still can't read a stored secret.

**Budgets**
- The container budget goes from 5 to 6. The architecture README still counts 4, leaving out `backup`; the build fixes that row.
- The build measures idle RAM with the broker, and raises the `< 250 MB` budget in the architecture README if it no longer holds.

## Why

The app process faces the internet (HTTP API, MCP, review links, OAuth callbacks), parses untrusted input (RSS, URL import, CSV) and loads most dependencies. Today it also holds the KEK and can decrypt every workspace's tokens. One remote-code bug or one bad dependency release exposes every connected account at once.

This changes database roles, the container layout and where provider code runs. Every provider, every sealed secret and every self-hosted deployment depend on it, so it's costly to undo.

## Rejected

- **A token-injecting proxy at egress**, where the app builds each request with a placeholder and the broker swaps in the token. The app could steer the placeholder into a field that gets published or echoed back, such as the text of a post. The broker also couldn't tell which signed content a raw request carries, so it couldn't enforce ADR-0096.
- **Binding destination columns into the AAD instead of guarding their grants.** A changed host would then fail to decrypt rather than be refused, so the app could still break a channel silently, and every row would need re-sealing. A column grant refuses the write itself.
- **A second process inside the app container under another user.** It shares the filesystem and the kernel namespaces, so one mistake in file permissions undoes the separation.
- **The broker inside the `media` container.** Media parsing is the riskiest surface there is.
- **The KEK in a TPM or key-management service while the app still decrypts.** It protects stolen disks and backups, but not a compromised app process. It can come later as an option for the broker's KEK.
- **A KEK per workspace.** It would limit what one leaked key exposes, but the app would still hold all of them.

## Revisit when

- the broker breaks the RAM or latency budget;
- a provider needs a secret where the broker can't build the call (for example, an upload the browser makes directly);
- a TPM or key-management option for the broker's KEK is designed;
- hosted mode runs app replicas on other hosts than the broker: a socket on a shared volume can't reach across hosts, so the transport between them needs its own ADR.
