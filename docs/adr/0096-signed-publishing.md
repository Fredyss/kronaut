# ADR-0096: Nothing publishes without a person's passkey sign-off

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:**
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): an approval is a sign-off over the hash.
  - [ADR-0011](0011-schedule-bound-as-columns.md): a bound time is signed.
  - [ADR-0016](0016-client-review-links.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): a reviewer's approval needs the member's sign-off.
  - [ADR-0027](0027-frozen-scope-vocabulary.md) and [ADR-0028](0028-roles-and-the-approval-flag.md): signers and policy are signed by owners.
  - [ADR-0042](0042-approval-policy-defaults.md) and [ADR-0059](0059-approval-policy-from-the-destinations-brands.md): policy `none` still needs a sign-off, and the broker reads only signed policy.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): the broker makes the swap.
  - [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md): the requester is signed.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md): a standing approval is a signed grant that waits 24 hours.
  - [ADR-0095](0095-credential-broker.md): the broker gets its own mail login for security notices.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): what a missing sign-off does.
  - [ADR-0087](0087-tiktok-posts-need-a-persons-consent.md): consent is signed.
- **Enforced by:** nothing yet. The build spec carries the event × outcome table for claims, sends, retries and withdrawals. Planned:
  - broker tests that refuse a `public` step without a valid sign-off set, one for each attack this ADR names;
  - a database test showing that only the broker role writes the signer chain, the signed policy, the nonce ledger and withdrawals.

## Decision

**Goal:** a stolen database, a stolen API key, a rogue agent or a fully compromised app process can't publish anything that no person signed off.

The broker of [ADR-0095](0095-credential-broker.md) checks every sign-off and alone can publish. The word *sign-off* is used because *signature* already names a saved text in the glossary.

**What a sign-off is**

- **A sign-off is a WebAuthn assertion** made with a passkey, with user verification required (`userVerification: "required"`, UV flag set).
- **The challenge is the SHA-256 of a statement:** canonical JSON (ADR-0010's JCS rules) that names the statement's kind and version, the workspace, the signer, a nonce and the fields of its kind.
- **The nonce comes from the broker,** at least 16 random bytes. The broker accepts it once, within minutes of issuing it.
- **The broker stores the statement and the raw assertion** (authenticator data, client data JSON, signature, credential id). It re-checks them itself against the stored public key, the RP ID and the origin.
- **The RP ID is the hostname of the instance's public URL when its first passkey is enrolled.** WebAuthn needs HTTPS and a domain name, not an IP address.
  - **Moving to a new domain:** passkeys keep working only while the old domain serves `/.well-known/webauthn` for the new origin (Related Origin Requests), and the RP ID stays the old hostname. Otherwise everyone enrols again under a new root.

**Statement kinds**

- **Publish:** one or more destinations. Each entry names:
  - the destination, the post and the channel;
  - the content hash, which the broker recomputes itself from the frozen revision before sending;
  - the requester: the person who opened the request, or for an API key's request, the key and its sponsor (ADR-0077);
  - the scheduled wall time and time zone, or `unbound` where the signed policy allows an unbound approval;
  - the channels of every destination the post has when it is signed, so that the broker can combine their policies;
  - for a channel whose provider needs consent (ADR-0087), the consent choices.
  - **Batches:** one touch may sign a batch of at most 100 entries (a tuning value), such as a CSV import, a calendar selection or the posts of a review link.
- **Standing grant ([ADR-0084](0084-standing-approval-for-an-api-key.md)):** an API key and its sponsor, a channel, a window and a daily cap.
- **Feed grant (RSS autopost):** a feed, a channel, the template's hash, a window and a daily cap.
- **Evergreen grant:** an evergreen post, a channel, the content hash, a window and a daily cap.
- **Series grant:** the series, a channel, the per-destination content hash, the recurrence rule, its time zone, a window and a daily cap. The broker expands the rule itself from local wall time.
- **No grants on two kinds of channel:**
  - a channel whose provider needs consent;
  - a channel whose provider can't be published by the worker.
- **Signer entry:** the member, a public key, whether the member is an owner, and per channel whether the key may schedule, approve or both. Only an owner, or the root, may sign an entry that makes someone an owner.
- **Policy:** for each brand, the mode, the approval count, whether self-approval is allowed, the reschedule tolerance, whether reviewer links count and whether an approval may leave the time unbound; and which brand each channel belongs to. Moving a channel to another brand is a policy change.
- **Root change:** a new root, signed by the old one.
- **High-impact statements wait 24 hours:** a signer entry, an owner change, a policy change that loosens anything, a root change and every grant take effect 24 hours after the broker accepts them. The broker sends its own notice of each one at once, with its own mail login, so the app can't suppress it. Within the 24 hours, any owner, or the person named, can withdraw it. A change that only tightens, and every withdrawal, apply at once.

**When the broker publishes**

- **A `public` step goes out only when its destination is covered by sign-offs that name it and are not yet spent.** Its post, channel, recomputed content hash and consent must match.
  - **Time:** the broker uses its own clock, never a time the app reports. A bound sign-off covers a send from its signed time, minus the policy's reschedule tolerance, up to a late limit after the signed time plus that tolerance. The late limit is a tuning value set in the build spec, so that retries can still run.
  - **Policy:** the broker combines the signed policies of every brand among the channels the sign-off names for the post; the strictest value wins in each field, as in ADR-0059.
  - **Under policy `none`:** one sign-off from a member who may schedule on that channel.
  - **Under `required`:** sign-offs from as many distinct members as the combined policy asks for, each allowed to approve on that channel. A member's sign-off counts only once, however many passkeys they hold. Where the policy refuses self-approval, the requester's sign-off doesn't count, and for a key's request neither does the sponsor's.
  - **Or a live grant that covers it.** The grant must be signed by a member who may approve on the channel, and the combined policy must ask for at most one approval and, for a standing grant whose granter is the sponsor, allow self-approval (ADR-0084). A grant ends when its signer leaves the chain. The broker counts each grant's daily cap in its own ledger, by the day of its own clock in the grant's signed time zone. A grant's cover doesn't depend on per-destination sign-offs, so a key's own edits and moves stay covered, as in ADR-0084.
- **When a sign-off is spent:** when its destination reaches a final state at the broker. Each `public` step of it is sent at most once (ADR-0095); a send again after `unconfirmed` needs a new sign-off.
- **The broker reads policy and signers only from signed statements,** never from the app's tables.
- **A newer sign-off for a destination supersedes every older one.** A withdrawal ends them all. Neither can be undone, so a cancelled, moved or edited post can't go out on an old sign-off.
- **Withdrawing needs no sign-off:**
  - **covers:** a cancel, an unschedule, a move beyond the policy's reschedule tolerance, an edit, a revoked grant, a removed signer or a revoked passkey;
  - **why none:** refusing to publish is always the safe direction;
  - **where it lands:** each one lands at once in a table only the broker writes.
  - **Two exceptions:** the root and the last owner in the chain leave only through a root change or the break-glass CLI. An empty chain never takes a new root through the app.
- **Short links (ADR-0058):** the broker calls the shortener itself and records which short link replaced which long link, so the app can't point a signed long link at another URL.
- **Never signs off:** an API key, an agent, an MCP tool, a reviewer or the worker. The rule that no key or agent can approve now also holds cryptographically.
- **Review links:** the member who makes or updates a deciding link signs off the posts in it. That sign-off is the member's vote, which ADR-0090 already counts once with the reviewer's. A reviewer's decision is the client's agreement, never a sign-off. An edit, or a move beyond the tolerance, after the link was made needs a new sign-off from the member.

**Who may sign**

- **The signer chain belongs to the workspace** and only the broker writes it.
- **Its root is the owner's first passkey,** accepted on first use. The broker emails its fingerprint to the owner, and Settings shows it.
- **An owner signs every signer entry and every policy change,** except a person's further passkey (below). The broker knows owners only from signed entries. An admin's change to members or policy in the app has no effect at the broker until an owner signs it.
- **A person's further passkey** is signed by one of their own passkeys already in the chain, and gets exactly the rights of that entry, never more.
- **A person who lost every passkey** is entered again by an owner; an owner who lost theirs, by another owner or else the break-glass CLI running with the broker's authority.
- **Waiting period:** a new passkey is a signer entry, so it can sign only 24 hours after the broker accepts it, and the broker sends the email.
- **Backup flags:** the broker stores each passkey's flags (BE, BS) for display and for a later device-bound rule. It doesn't rely on the sign counter, which synced passkeys don't keep.

**Rollout**

- **Release 1** ships passkey enrolment, sign-offs in every flow and the broker in report mode: it records each publish it would refuse and refuses none. The owner sees how many scheduled destinations still lack a sign-off.
- **Release 2** enforces it.
  - A destination not covered at its claim goes to `draft` with the reason `signoff_required`, or to `blocked` once its main item is live (ADR-0085's rule).
  - The owner is notified. The sign-offs the policy asks for, one touch per member for the whole batch, release them.
- **An instance can't go from before release 1 straight to release 2;** the migrations enforce the order.

**What it doesn't cover**

- **A server compromised while someone signs:**
  - It can serve a page that shows one text and asks for a sign-off over another, because a passkey prompt shows the site, not what is signed.
  - A swapped touch on a routine sign-off can be turned into a high-impact statement, such as a grant or a new passkey. That statement waits 24 hours, and the broker announces it itself, so it can be seen and withdrawn before it acts.
  - So the approval page's own integrity (strict CSP, Trusted Types, the shipped bundle) is the trust boundary. A live, targeted attack stays possible: it can publish one batch at once, or more after a 24-hour wait that the broker's notices announce. A silent mass attack does not.
- **The first owner passkey is trusted on first use.**
- **Grants are blind to content.** While the app is compromised, it can publish anything up to a grant's daily cap on that grant's channel.
- **Media:** the broker checks the bytes it reads against the master's sha256. A rendition a provider fetches by URL is not bound.
- **What still depends on the app:**
  - a withdrawal, until it reaches the broker;
  - a reviewer's decision, which it can misreport. The member's sign-off still bounds what publishes.

## Why

GOAL.md promises that a human keeps control of what gets published. Today that promise holds only as long as the app process, its database role and its policy tables are honest. Making it cryptographic changes what a published post needs, the approval and scheduling flows, the review links and the roll-out for every existing instance. Undoing it later would void every sign-off users made.

## Rejected

- **Sign-offs only where the policy requires approval.** Policy `none` is the default of every new workspace, so the promise would hold almost nowhere.
- **An email code, or a password plus an email code, as a sign-off.** A compromised server sends the email and checks the password, so it could sign for itself.
- **A reviewer's own passkey, authorized by the email code.** It looks like a sign-off but isn't one against a compromised server, for the same reason.
- **A countersignature after the client approves.** It adds a wait after every client approval. Signing ahead gives the same guarantee.
- **The content hash alone as the challenge, or a nonce from the app.** WebAuthn requires an unguessable challenge from the relying party, and either would let an old sign-off be replayed.
- **A statement without the destination.** A copied destination would then inherit the sign-off of a cancelled one.
- **Approval rules, brand membership or the requester read from the app's tables.** A compromised app could add a signer, loosen the policy or count the requester as an approver.
- **Enforcement from the first release, or a grace date.** Scheduled posts would be missed, or a known hole would stay open until the date.

## Revisit when

- browsers ship a WebAuthn extension that shows the signed text to the person;
- MCP clients bind agent tokens to a key (DPoP). The broker could then check that a key really asked for a post under a standing grant;
- a native approval app is planned;
- teams need admins, not only owners, to sign people in.
