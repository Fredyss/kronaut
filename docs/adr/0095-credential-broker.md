# ADR-0095: A credential broker holds every sealed secret

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0021](0021-credential-envelope-encryption.md): at runtime only the broker holds the KEK, besides the break-glass `cli`.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md) and [ADR-0094](0094-provider-apps-workspace-column-grants.md): the app role loses its grants on sealed columns and on what the rule below guards.
  - Every ADR whose step uses a sealed secret now runs that step in the broker, among them [ADR-0008](0008-write-ahead-public-send-marker.md), [ADR-0009](0009-token-refresh-lease.md), [ADR-0031](0031-outgoing-webhooks.md), [ADR-0049](0049-oauth-channel-connect-flow.md), [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md) and [ADR-0061](0061-instance-bot-token.md).
- **Enforced by:** nothing yet. Planned:
  - a `tools/lint` rule that only the broker and the break-glass CLI import `@kronaut/credentials`;
  - TEN-04 in `packages/db/test/privileges.sql`: `kronaut_app` can't read a sealed column or write what the rule below guards;
  - a compose lint: only the broker and `cli` mount a `kek_*` secret, only the broker mounts its own database and mail logins, the owner login is never mounted into `app` or the broker, only `cli` mounts the operator login (`operator_database_url`), and only `app` and the broker mount the socket volume;
  - a `doctor` check (ADR-0096) that the broker's host reaches the broker alone;
  - the secret canary, run across the broker's answers.

## Decision

**Goal:** a fully compromised app process can't read any stored workspace secret, or send one anywhere but where it was meant to go. [ADR-0096](0096-signed-publishing.md) limits what it may publish.

- **The broker is a separate process in its own container,** from the same image, under its own database role. That role is bound by `tenant_isolation` like `kronaut_app`, never `BYPASSRLS`.
- **The app calls it only over a Unix socket** on a volume that only the two of them mount. The broker reaches the internet on an egress network of its own.
- **Only the broker holds a KEK at runtime,** and the break-glass `cli`, which an operator runs one command at a time. ADR-0021's envelope is unchanged.
- **Every use of a sealed secret runs in the broker:** provider steps, shortener calls, webhook signing, Meta's signed requests and TOTP checks. The app names an action with typed inputs. No answer carries a stored secret; a secret made for a person to copy once is returned once.
- **The rule:** whatever the broker reads to decide which secret is used and where it goes, or whether, what and where a `public` step sends, is either covered by an ADR-0096 sign-off or written only by the broker. The app may read it, never change it. A changed host, app or account that a secret is used with drops that secret.
- **Two named exceptions, both reached only from the `cli` container:**
  - `kronaut_operator` registers instance apps and writes their sealed and destination columns (ADR-0051, ADR-0056, ADR-0061);
  - the break-glass request table: only the owner login writes it, and the app can neither read nor write it. The broker treats a request as one from the app, behind ADR-0096's wait and notices.
- **The app sees only that a secret is set,** through a flag the broker writes. Clearing a sealed value is a broker action too.
- **A connect's pending state and the picker's candidates are the broker's:** sealed under the KEK, in storage only the broker reads and writes, so the app can't swap the server or app a new token goes to.
- **A send that may have reached the provider is never repeated on the app's word.**
- **For ADR-0096, the broker also:**
  - serves its withdraw links and the enrolment page for every passkey on a public listener, on a first-level host of its own under ADR-0096's RP ID that the app never serves, with no cookie state;
  - sends security notices through a mail login of its own;
  - takes break-glass requests only from that table.

**Left to the build spec,** each with its event × outcome table before any code: which columns and tables the rule covers, how the broker reaches tables outside `tenant_isolation`, the send record and its re-sends, and erasure.

**What it doesn't cover**
- `KRONAUT_SECRET`, session, API-key, review and reset tokens, and the SMTP password stay in the app. `oauth-pending/v1` is no longer used. The tokens are stored only as HMACs or random lookups, and the SMTP password is the operator's, not a workspace's.
- A secret a person types in while the app is compromised passes through the app on its way to the broker.
- A one-time secret the broker makes while the app is compromised, such as a new webhook secret or a TOTP seed, is returned through the app, so recovery means rotating it.
- While the app is compromised, the broker signs whatever webhook payload the app hands it, for the workspace's own endpoints.

**Budgets:** the stack goes from 5 to 6 long-running containers. The build measures idle RAM and raises the `< 250 MB` budget if it no longer holds.

## Why

The app process faces the internet (HTTP API, MCP, review links, OAuth callbacks), parses untrusted input (RSS, URL import, CSV) and loads most dependencies. Today it also holds the KEK and can decrypt every workspace's tokens. One remote-code bug or one bad dependency release exposes every connected account at once.

This changes database roles, the container layout and where provider code runs. Every provider, every sealed secret and every self-hosted deployment depend on it, so it's costly to undo.

## Rejected

- **A token-injecting proxy at egress,** where the app builds each request with a placeholder and the broker swaps in the token. The app could steer the placeholder into a field that gets published or echoed back, and the broker couldn't tell which signed content a raw request carries.
- **Binding the host, app or account into the AAD instead of guarding their grants.** A changed host would fail to decrypt rather than be refused, and every row would need re-sealing.
- **A second process inside the app container under another user.** One mistake in file permissions undoes the separation.
- **The broker inside the `media` container.** Media parsing is the riskiest surface there is.
- **The KEK in a TPM or key-management service while the app still decrypts.** It protects stolen disks and backups, not a compromised app process. It can come later as an option for the broker's KEK.
- **A KEK per workspace.** The app would still hold all of them.

## Revisit when

- the broker breaks the RAM or latency budget;
- a provider needs a secret where the broker can't build the call (for example, an upload the browser makes directly);
- a TPM or key-management option for the broker's KEK is designed;
- hosted mode runs app replicas on other hosts than the broker: a socket on a shared volume can't reach across hosts.
