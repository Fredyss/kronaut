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
  - [ADR-0084](0084-standing-approval-for-an-api-key.md): a standing approval is a signed grant that waits 24 hours and whose cap the broker counts.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): what a missing sign-off does.
  - [ADR-0087](0087-tiktok-posts-need-a-persons-consent.md): consent is signed.
  - [ADR-0095](0095-credential-broker.md): the broker gets its own mail login and one withdraw-only public route.
- **Enforced by:** nothing yet. Planned:
  - broker tests that refuse a `public` step without a valid sign-off set, one for each attack this ADR names;
  - a database test showing that only the broker role writes the signer chain, the signed policy, the nonce ledger and withdrawals.

## Decision

**Goal:** a stolen database, a stolen API key, a rogue agent or a fully compromised app process can't publish anything that no person signed off.

The broker of [ADR-0095](0095-credential-broker.md) checks every sign-off and alone can publish. This ADR fixes what is signed, who may sign and what the broker trusts. The build spec settles the exact rules (see the end of this section). The word *sign-off* is used because *signature* already names a saved text in the glossary.

**What a sign-off is**

- **A sign-off is a WebAuthn assertion** made with a passkey, with user verification required (`userVerification: "required"`, UV flag set).
- **The challenge is the SHA-256 of a statement:** canonical JSON (ADR-0010's JCS rules) that names:
  - the statement's kind and version;
  - the workspace;
  - the signer;
  - a nonce;
  - the fields of its kind.
- **The nonce comes from the broker,** at least 16 random bytes. The broker accepts it once, within minutes of issuing it.
- **The broker stores the statement and the raw assertion,** and re-checks them itself against the stored public key, the RP ID and the origin.
- **The RP ID is the hostname of the instance's public URL when its first passkey is enrolled.**
  - WebAuthn needs HTTPS and a domain name, not an IP address.
  - **Moving to a new domain:** passkeys keep working only while the old domain serves `/.well-known/webauthn` for the new origin (Related Origin Requests); the RP ID stays the old hostname. Otherwise everyone enrols again under a new root.

**What is signed**

- **Publish.** Each entry names:
  - the destination, the post and the channel;
  - the content hash, which the broker recomputes from the frozen revision before sending;
  - the requester: a person, or a key and its sponsor (ADR-0077);
  - the scheduled wall time and time zone, or `unbound` where the signed policy allows it;
  - the channels of the post's destinations when it is signed;
  - for a provider that needs consent (ADR-0087), the consent choices.

  One touch signs a batch of at most 100 entries (a tuning value).
- **Grants:** standing (ADR-0084), feed (RSS autopost), evergreen and series.
  - **Each one names:** its subject, one channel, a window, a time zone and a daily cap.
  - **No grants** on a channel whose provider needs consent or can't be published by the worker.
- **Signer entry:** a member's rights, signed by an owner.
  - **Holds:** whether they are an owner, per channel whether they may schedule, approve or both, and the address the broker sends their security notices to.
  - **Rights belong to the member, not to one key.** An entry accepted later replaces older ones for all their keys.
  - **Timing:** an entry that makes someone an owner or changes their address waits as a whole; any other entry applies at once and cancels the member's older entries that are still waiting.
- **Key:** one public key added to a member. While the member holds no key, in effect or waiting, an owner signs it; otherwise one of the member's own keys does. Removing a key is a withdrawal.
- **Policy:** per brand, the fields of ADR-0042 and ADR-0059, plus whether an approval may leave the time unbound, and which brand each channel belongs to.
- **Root change:** a new root, signed by the old one.

**What the broker trusts**

- **Only signed statements.** It never reads policy, signers, owners, brand membership, requesters or notice addresses from the app's tables.
- **Its own clock, never a time the app reports.** A sign-off covers a send only near its signed time; a grant only inside its window.
- **A `public` step goes out only when its destination is covered,** by either of:
  - **sign-offs** that name it, with a matching post, channel, recomputed content hash and consent, meeting the signed policy combined over the post's signed channels as ADR-0059 combines it:
    - under `none`, one member who may schedule;
    - under `required`, as many distinct members as the policy asks, each allowed to approve;
    - a member counts once, and self-approval follows the signed policy and requester;
  - **a live grant**, under ADR-0084's conditions, checked against signed statements.
- **Only the newest version counts.** A version is a destination's content hash, its time and its channels. A sign-off over a version the broker accepted later ends the sign-offs over every other version of that destination, so reverting a post brings no old sign-off back. A sign-off also stops counting when the destination no longer matches it, with a move within the reschedule tolerance allowed. Sign-offs over the same version add up toward the approval count.
- **Each `public` step is sent at most once** (ADR-0095). A send again after `unconfirmed` needs a new sign-off.
- **Withdrawing needs no sign-off,** because refusing to publish is always safe. It covers a cancel, an unschedule, an edit, a revoked grant, a removed signer and a revoked passkey.
  - The root and the last owner leave only through a root change or the break-glass CLI.
  - An empty chain never takes a new root through the app.
- **Short links (ADR-0058):** the broker calls the shortener and records the mapping itself.
- **Never signs off:** an API key, an agent, an MCP tool, a reviewer or the worker.
- **Review links:** the member who makes or updates a deciding link signs off its posts. That is the member's vote, counted once with the reviewer's (ADR-0090). A reviewer's decision is the client's agreement, never a sign-off.

**Who may sign**

- **The signer chain belongs to the workspace,** and only the broker writes it.
- **The root is the owner's first passkey,** accepted on first use. The broker emails its fingerprint and Settings shows it.
- **An owner signs every signer entry and every policy change.** A person's further key is signed by one of their own keys and gets exactly that member's rights.
- **Lost every passkey:** the lost keys are withdrawn first, so the member holds none, and then an owner signs their new key. An owner who lost theirs is entered by another owner, or else by the break-glass CLI. The owner who holds the root comes back only through the break-glass CLI, since the root changes only with the old root's sign-off.
- **Backup flags:** the broker stores each key's BE and BS flags. It never relies on the sign counter.

**Changes that give publishing power wait 24 hours**

- **These wait:**
  - a new key (a new member's first passkey or a further one);
  - an owner change, or a change of a notice address;
  - a root change;
  - a policy change that loosens anything;
  - every grant.

  Each takes effect 24 hours after the broker accepts it.
- **Everything else applies at once:** rights on channels, every tightening, every withdrawal, and a workspace's first root with the policy signed alongside it.
- **The broker announces each waiting change itself** at once, with its own mail login, to the owners and to the person named, at the addresses in effect. When an address changes, the old one is warned as well as the new one.
- **Each notice carries a one-time withdraw link** that the broker serves on its own public route, which can only withdraw. So a person can stop the change even while the app is compromised.

**Rollout**

- **Release 1** ships enrolment, sign-offs in every flow and the broker in report mode: it records each publish it would refuse and refuses none.
- **Release 2** enforces.
  - A destination not covered at its claim goes to `draft` with the reason `signoff_required`, or to `blocked` once its main item is live (ADR-0085).
  - The owner is notified. The sign-offs the policy asks for, one touch per member for the whole batch, release them.
- **No skipping:** an instance can't go from before release 1 straight to release 2.

**What the build spec settles** (with its event × outcome table)
- **Time rules:** the late limit after a signed time, and how a grant's window and daily cap are counted by the broker's clock.
- **Grant checks:** how ADR-0084's live conditions are checked from signed statements, including when a granter loses a right.
- **Spending:** when a sign-off is spent across a destination's items (ADR-0055) and its retries.
- **Enrolment UX:** the flows for enrolment, notices and withdraw links.

**What it doesn't cover**
- **A server compromised while someone signs:**
  - It can show one text and get a sign-off over another, because a passkey prompt shows the site, not what is signed.
  - Such a touch publishes at most one batch at once. Anything that gives power waits 24 hours behind a notice the person can act on.
  - The approval page's integrity (strict CSP, Trusted Types, the shipped bundle) is the trust boundary.
- **The first owner passkey is trusted on first use.**
- **Grants are blind to content:** a compromised app can publish anything up to a grant's daily cap on its channel.
- **Media:** a rendition a provider fetches by URL is not bound. The broker checks only the bytes it reads.
- **The app can still:**
  - drop a withdrawal sent through it, which is why the notice links bypass it;
  - withdraw changes nobody asked to withdraw, a denial that never publishes;
  - misreport a reviewer's decision, which the member's sign-off still bounds.
- **A dishonest owner** can withdraw a member's keys and enrol a key of their own in that member's name, to vote twice. The new key waits 24 hours and the broker warns the member, who can withdraw it; nothing else stops it.

## Why

GOAL.md promises that a human keeps control of what gets published. Today that promise holds only as long as the app process, its database role and its policy tables are honest. Making it cryptographic changes what a published post needs, the approval and scheduling flows, the review links and the roll-out for every existing instance. Undoing it later would void every sign-off users made.

## Rejected

- **Sign-offs only where the policy requires approval.** Policy `none` is the default of every new workspace, so the promise would hold almost nowhere.
- **An email code, or a password plus an email code, as a sign-off.** A compromised server sends the email and checks the password, so it could sign for itself.
- **A reviewer's own passkey, authorized by the email code.** It looks like a sign-off but isn't one against a compromised server, for the same reason.
- **A countersignature after the client approves.** It adds a wait after every client approval. Signing ahead gives the same guarantee.
- **The content hash alone as the challenge, or a nonce from the app.** WebAuthn requires an unguessable challenge from the relying party, and either would let an old sign-off be replayed.
- **A statement without the destination.** A copied destination would inherit a cancelled one's sign-off.
- **Rules, owners, brands, requesters or notice addresses read from the app's tables.** A compromised app could add a signer, loosen the policy or redirect the warnings.
- **The 24-hour wait without a withdraw route that bypasses the app,** or withdrawals through the server CLI only. A long compromise, or anyone without shell access, would get the warning and be unable to act on it.
- **Every change waits, including setup and rights for existing keys.** A rights change publishes nothing without that person's own sign-off, and an instant setup protects nothing less.
- **Enforcement from the first release, or a grace date.** Scheduled posts would be missed, or a known hole would stay open until the date.

## Revisit when

- browsers ship a WebAuthn extension that shows the signed text to the person;
- MCP clients bind agent tokens to a key (DPoP), so the broker could check that a key really asked for a post under a standing grant;
- a native approval app is planned;
- teams need admins, not only owners, to sign people in.
