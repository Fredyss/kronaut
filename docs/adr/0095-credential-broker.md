# ADR-0095: A credential broker holds every sealed secret

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0021](0021-credential-envelope-encryption.md) (who holds the KEK), [ADR-0056](0056-least-privilege-global-tables-third-revision.md) and [ADR-0094](0094-provider-apps-workspace-column-grants.md) (the app role's grants on sealed columns)
- **Enforced by:** nothing yet. Planned: a `tools/lint` rule that only the broker imports `@kronaut/credentials`; TEN-04 in `packages/db/test/privileges.sql` showing that `kronaut_app` can read no sealed column; a compose lint that only the broker service mounts a `kek_*` secret; the secret canary run across the broker's answers.

## Decision

**Goal:** a fully compromised app process can't read any stored secret. It can only ask for actions it could already take, and [ADR-0096](0096-signed-publishing.md) limits what it may publish.

- **The broker is a separate process in its own container.** It runs from the same image under its own server role, and is the fifth container of the self-hosted stack. It listens only on an internal network that the app reaches and that `cloudflared` and `media` don't.
- **Only the broker holds a KEK.** `KRONAUT_KEK_<v>` is mounted into the broker container and the break-glass `cli` container, never into `app` or `media`. ADR-0021's envelope (per-row DEK, AES-256-GCM, AAD, re-wrap on rotation) is unchanged.
- **Only the broker's database role reads or writes a sealed column.** Today these are the ciphertext, nonce, wrapped-DEK and KEK-version columns of:
  - `account_credentials`;
  - `provider_apps` (client secret, bot token);
  - `provider_app_keys`;
  - `webhook_endpoints` (current and previous secret);
  - `link_shorteners`;
  - `users` (TOTP).

  The `kronaut_app` role keeps its access to every other column of these tables. A new sealed column gets the same grants.
- **Every use of a sealed secret runs in the broker.** It covers provider steps (connect exchange, refresh, publish, analytics, comments, revoke and live checks), shortener calls, signing outgoing webhooks, signing provider-app client assertions and checking TOTP codes.
  - **What the app sends:** the app names an action and sends typed inputs, and the broker runs the provider code itself.
  - **What the broker returns:** no answer carries a plaintext secret, a sealed value, or a provider response that holds one.
  - **One exception:** a secret made for a person to copy once, such as a new webhook secret, is generated in the broker and returned once, the way an API key is shown once today.
- **A step whose effect is `public` is built by the broker** from the destination's frozen content in the database. The broker sends it only when ADR-0096 allows it. It records each public step it sends in a table only it can write, and refuses to send the same step twice, so the app can't make it repeat a post.
- **Short links (ADR-0058) are swapped in by the broker at the first claim,** since the shortener key is a sealed secret.
- **Out of scope** (these stay in the app):
  - `KRONAUT_SECRET` and its purpose keys;
  - session, API-key, review and reset tokens;
  - the SMTP password.

  The tokens are stored only as HMACs or as random lookups, so the database holds no plaintext of them to steal. The SMTP password is a deployment secret of the operator, not a secret a workspace entrusted to Kronaut.
- **Budgets:** the container budget goes from 4 to 5. The build measures idle RAM with the broker, and raises the `< 250 MB` budget in the architecture README if it no longer holds.

## Why

The app process faces the internet (HTTP API, MCP, review links, OAuth callbacks), parses untrusted input (RSS, URL import, CSV) and loads most dependencies. Today it also holds the KEK and can decrypt every workspace's tokens, so one remote-code bug or one bad dependency release exposes every connected account at once. This changes database roles, the container layout and where provider code runs. Every provider, every sealed secret and every self-hosted deployment depend on it, so it's costly to undo.

## Rejected

- **A token-injecting proxy at egress**, where the app builds each request with a placeholder and the broker swaps in the token. The app could steer the placeholder into a field that gets published or echoed back, such as the text of a post. The broker also couldn't tell which signed content a raw request carries, so it couldn't enforce ADR-0096.
- **A second process inside the app container under another user.** It shares the filesystem and the kernel namespaces, so one mistake in file permissions undoes the separation.
- **The broker inside the `media` container.** Media parsing is the riskiest surface there is.
- **The KEK in a TPM or key-management service while the app still decrypts.** It protects stolen disks and backups, but not a compromised app process. It can come later as an option for the broker's KEK.
- **A KEK per workspace.** It would limit what one leaked key exposes, but the app would still hold all of them.

## Revisit when

- the broker breaks the RAM or latency budget;
- a provider needs a secret where the broker can't build the call (for example, an upload the browser makes directly);
- a TPM or key-management option for the broker's KEK is designed.
