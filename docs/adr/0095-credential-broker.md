# ADR-0095: A credential broker holds every sealed secret

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0021](0021-credential-envelope-encryption.md): who holds the KEK.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md) and [ADR-0094](0094-provider-apps-workspace-column-grants.md): the app role's grants on sealed and destination columns.
  - [ADR-0008](0008-write-ahead-public-send-marker.md): the write-ahead marker is kept by the broker.
  - [ADR-0009](0009-token-refresh-lease.md): the refresh lease is taken by the broker.
  - [ADR-0031](0031-outgoing-webhooks.md) and [ADR-0069](0069-outgoing-webhook-delivery.md): webhook signing.
  - [ADR-0047](0047-bluesky-client-signing-keys.md) and [ADR-0050](0050-bluesky-client-signing-keys-revised.md): signing-key reads.
  - [ADR-0053](0053-multi-account-channel-connect.md): the broker keeps a connect's pending state.
  - [ADR-0057](0057-meta-data-deletion-and-deauthorize-callbacks.md): signed-request checks.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): the swap at the first claim.
  - [ADR-0061](0061-instance-bot-token.md): bot-token use.
  - [ADR-0062](0062-kronaut-picker-for-providers-without-one.md): the picker's confirm writes a broker-only column, so it runs in the broker.
- **Enforced by:** nothing yet. Planned:
  - a `tools/lint` rule that only the broker and the break-glass CLI import `@kronaut/credentials`;
  - TEN-04 in `packages/db/test/privileges.sql`, showing that `kronaut_app` can't read a sealed column or write a destination column;
  - a compose lint that only the broker and `cli` services mount a `kek_*` secret or the broker's database login, that only the broker mounts its mail login, that only `app` and the broker mount the socket volume, and that `cloudflared` shares a network with the broker's withdraw listener only;
  - the secret canary, run across the broker's answers.

## Decision

**Goal:** a fully compromised app process can't read any stored secret, or send one anywhere but where it was meant to go. It can only ask for actions it could already take, and [ADR-0096](0096-signed-publishing.md) limits what it may publish.

**Where the broker runs**

- **The broker is a separate process in its own container.** It runs from the same image under its own server role, and is the fifth container of the self-hosted stack.
  - **The app's calls arrive on a Unix socket,** on a volume that only `app` and the broker mount. No network address serves them, so neither `cloudflared` nor `media` can reach them. The broker reaches the internet on its own egress network, which no other service joins.
  - **A separate withdraw listener:** the one-time withdraw links of ADR-0096's security notices are served on a listener of their own, on its own port and on the only network the broker shares with `cloudflared`. That listener can withdraw a pending change and nothing else, so a person can act on a warning even while the app is compromised. Since the app's calls arrive only on the socket, no tunnel setting, path trick or bind address reaches a broker action from the internet.
- **Only the broker holds a KEK at runtime.** `KRONAUT_KEK_<v>` is mounted into the broker container, and into the break-glass `cli` container, which an operator with shell access runs one command at a time. It is never mounted into `app` or `media`. ADR-0021's envelope (per-row DEK, AES-256-GCM, AAD, re-wrap on rotation) is unchanged.

**What only the broker reads or writes**

- **Sealed columns:** only the broker's database role, and `kronaut_operator` for the CLI's app registration (ADR-0056, ADR-0061), reads or writes a sealed column. Today these are the ciphertext, nonce, wrapped-DEK and KEK-version columns of:
  - `account_credentials`;
  - `provider_apps` (client secret, bot token);
  - `provider_app_keys`;
  - `webhook_endpoints` (current and previous secret);
  - `link_shorteners`;
  - `users` (TOTP).
- **Destination columns are guarded like sealed ones.** A column that chooses which host, app or account a secret is used with is written only by the broker (and by `kronaut_operator` where it registers apps). Otherwise the app could point a secret at a host it controls. Today these are:
  - `social_accounts.provider_app_id`;
  - `account_credentials.social_account_id`;
  - `provider_apps.instance_host`;
  - `link_shorteners.base_url`.

  A connect, a Mastodon app registration or a shortener's setup therefore runs in the broker. The broker also keeps a connect's pending state, from its start to its finish, and the channel picker's candidates (ADR-0062), in a table only it writes. The pending state holds the token endpoint, the server the token will be used with and any proof-of-possession key. If the app held that state, it could swap the server while a person connects. A new sealed or destination column gets the same grants.
- **The app keeps its access to every other column of these tables.**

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
- **One exception:** a secret made for a person to copy once, such as a new webhook secret, is generated in the broker and returned once, the way an API key is shown once today.
- **A step whose effect is `public` is built by the broker** from the destination's frozen content in the database, and sent only when ADR-0096 allows it.
  - The broker keeps ADR-0008's write-ahead marker itself, in a table only it writes.
  - Once a send of a step may have reached the provider, it refuses that step again, so the app can't make it repeat a post.
  - A step refused or failed before any request left stays retryable.
  - Two documented re-sends stay possible:
    - a send again after `unconfirmed`, on a person's new sign-off (ADR-0096);
    - a retry after the verifier finds the post absent, on the broker's own check with the provider, never on the app's word.
  - The event × outcome table for this belongs in the build spec.
- **Short links (ADR-0058) are swapped in by the broker at the first claim,** since the shortener key is a sealed secret.

**Out of scope** (these stay in the app)
- **Kept as before:**
  - `KRONAUT_SECRET` and its purpose keys;
  - session, API-key, review and reset tokens;
  - the SMTP password for ordinary mail. The broker gets its own mail login for security notices (ADR-0096), never the app's login or mail account, and sends them to addresses from signed signer entries, so the app can neither suppress nor redirect them.
- **Why these may stay:**
  - The tokens are stored only as HMACs or as random lookups, so the database holds no plaintext of them to steal.
  - The SMTP password is a deployment secret of the operator, not a secret a workspace entrusted to Kronaut.

**What it doesn't cover**
- **Secrets a person types in while the app is compromised:** a workspace app's client secret, a bot token or a shortener key passes through the app on its way to the broker.
- **Outgoing webhooks:** the broker signs the payload the app hands it, so while the app is compromised it can sign forged events to the workspace's own endpoints. Because the broker sets the timestamp, these events go stale as usual after recovery. It still can't read the secret.

**Budgets**
- The container budget goes from 4 to 5.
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
- a TPM or key-management option for the broker's KEK is designed.
