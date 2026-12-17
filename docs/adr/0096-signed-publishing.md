# ADR-0096: Nothing publishes without a person's passkey signature

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:** [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md) (an approval is a signature over the hash), [ADR-0016](0016-client-review-links.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md) (what a reviewer's approval needs), [ADR-0042](0042-approval-policy-defaults.md) (policy `none` still needs a signature), [ADR-0084](0084-standing-approval-for-an-api-key.md) (a standing approval is a signed grant)
- **Depends on:** [ADR-0095](0095-credential-broker.md) (the broker that checks signatures and alone can publish)
- **Enforced by:** nothing yet. Planned: broker tests that refuse a `public` step without a valid signature set; a database test showing that only the broker role writes the signer chain, the ledger and revocations.

## Decision

**Goal:** a stolen database, a stolen API key, a rogue agent or a fully compromised app process can't publish anything that no person signed.

**What is signed**

- **The signature is a WebAuthn assertion** made with a passkey, with user verification required (`userVerification: "required"`, UV flag set).
- **The challenge is the SHA-256 of a statement:** canonical JSON (ADR-0010's JCS rules) that names the statement's kind and version, the workspace, a fresh random nonce of at least 16 bytes, and the fields of its kind.
  - The nonce makes the challenge unguessable, as WebAuthn requires.
  - The fields bind it to exactly what it allows.
- **The broker stores the statement and the raw assertion** (authenticator data, client data JSON, signature, credential id). It re-checks them itself against the stored public key, the instance's RP ID and its origin.
- **Statement kinds:**
  - **Publish:** a list of destinations, each with its channel, content hash, scheduled wall time, time zone and tolerance. One touch can sign a batch, such as a CSV import, a calendar selection or the posts of a review link.
  - **Standing grant ([ADR-0084](0084-standing-approval-for-an-api-key.md)):** an API key, a channel, a window and a daily cap.
  - **Feed grant (RSS autopost):** a feed, a channel, the template's hash, a window and a daily cap.
  - **Series:** the series' content hash, its recurrence rule and its window.
  - **Signer entry** and **policy:** see *Who may sign* below.

**When the broker publishes**

- **A `public` step goes out only if the destination's channel, content hash and scheduled time, within its tolerance, are covered.**
  - **Under policy `none`:** one valid publish signature from a signer who may schedule on that channel. Scheduling is the signed act.
  - **Under `required`:** the policy's number of approvals, each a signature from a distinct signer who may approve on that channel. The scheduler's own signature counts only where the signed policy allows self-approval.
  - **Or a live signed grant** (standing, feed or series) that covers it. The broker counts each grant's daily cap in its own ledger.
- **The broker reads the policy only from the signed policy statements,** never from the app's tables.
- **Withdrawing needs no signature:**
  - **covers:** a cancel, an unschedule, a revoked grant, a removed signer, a revoked passkey;
  - **why none:** refusing to publish is always the safe direction;
  - **where it lands:** each is written at once to a table only the broker writes, so the app can't undo it.
- **Review links:** the member who makes or updates a deciding link signs the fingerprints of the posts in it. That signature is the member's vote, which ADR-0090 already counts once with the reviewer's. A reviewer's email code adds consent, never a signature, so an edit after the link was made needs the member to sign again.
- **Never signs:** an API key, an agent, an MCP tool, a reviewer or the worker. The `no key or agent can approve` rule now also holds in cryptography.

**Who may sign**

- **The signer chain belongs to the workspace** and only the broker writes it.
- **Its root is the owner's first passkey,** accepted on first use. Its fingerprint is emailed to the owner and shown in Settings.
- **An owner signs every signer entry** (a member, their passkey's public key, and whether they may schedule, approve or both) **and every policy change.**
- **A person's further passkey** is signed by one of their own passkeys already in the chain, and can sign only 24 hours later. Each new passkey sends an email.
- **A person who lost every passkey** is re-entered by another signer who may approve, or, on an instance with a single owner, by the break-glass CLI running with the broker's authority.
- **The broker stores each passkey's backup flags** (BE, BS). It doesn't rely on the sign counter, which synced passkeys don't keep.
- **The RP ID is the host of `KRONAUT_PUBLIC_URL`.** An instance that moves to a new domain keeps its passkeys only if the old domain keeps serving `/.well-known/webauthn` for the new origin (Related Origin Requests). Otherwise everyone enrols again, and the chain starts from a new root.

**Rollout**

- **Release 1** ships passkey enrolment, signing in every flow and the broker in report mode: the broker records each publish it would refuse and refuses none. The owner sees how many scheduled destinations are still unsigned.
- **Release 2** enforces it. A destination still unsigned at its claim is held as `signature_required` and the owner is notified. One batch signature releases everything held.
- **An instance can't go from before release 1 straight to release 2;** the migrations enforce the order.

**What it doesn't cover**

- **A server compromised at the moment someone approves** can serve a page that shows one text and asks for a signature over another. A passkey prompt shows the site, not what is signed. So the approval page's own integrity (strict CSP, Trusted Types, the shipped bundle) is the trust boundary, and a live, targeted attack stays possible. A silent mass attack does not.
- **The first owner passkey is trusted on first use.**
- **A standing or feed grant is blind to content.** While the app is compromised, it can claim a key's or a feed's posts up to the grant's cap on that channel.
- **Media a provider fetches by URL** is protected by the content-addressed storage key, not by the broker. The broker hashes only the media bytes it uploads itself.

## Why

GOAL.md promises that a human keeps control of what gets published. Today that promise holds only as long as the app process, its database role and its policy tables are honest. Making it cryptographic changes what a published post needs, the approval and scheduling flows, the review links and the roll-out for every existing instance. Undoing it later would void every signature the users made.

## Rejected

- **Signatures only where the policy requires approval.** Policy `none` is the default of every new workspace, so the promise would hold almost nowhere.
- **An email code, or a password plus an email code, as a signature.** A compromised server sends the email and checks the password, so it could sign for itself.
- **A reviewer's own passkey, authorized by the email code.** It looks like a signature but isn't one against a compromised server, for the same reason.
- **A countersignature after the client approves.** It adds a wait after every client approval. Signing ahead gives the same guarantee.
- **The content hash alone as the challenge.** WebAuthn requires an unguessable challenge, and a bare hash would let one signature be replayed for the same content.
- **The approval rules and the policy read from the app's tables.** A compromised app could add a signer or loosen the policy.
- **Enforcement from the first release, or a grace date.** Scheduled posts would be missed, or a known hole would stay open until the date.

## Revisit when

- browsers ship a WebAuthn extension that shows the signed text to the person;
- MCP clients bind agent tokens to a key (DPoP). The broker could then check that a key really asked for a post under a standing grant;
- a native approval app is planned;
- teams need admins, not only owners, to sign people in.
