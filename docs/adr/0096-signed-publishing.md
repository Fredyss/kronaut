# ADR-0096: Nothing publishes without a person's passkey sign-off

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:**
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): an approval is a sign-off over the hash.
  - [ADR-0011](0011-schedule-bound-as-columns.md): a bound time is signed.
  - [ADR-0016](0016-client-review-links.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): a reviewer's approval needs the member's sign-off, and an edit in a deciding link's set needs a new one.
  - [ADR-0027](0027-frozen-scope-vocabulary.md) and [ADR-0028](0028-roles-and-the-approval-flag.md): signers and policy are signed by owners.
  - [ADR-0042](0042-approval-policy-defaults.md) and [ADR-0059](0059-approval-policy-from-the-destinations-brands.md): policy `none` still needs a sign-off, and the broker reads only signed policy.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): the broker makes the swap, and a channel's shortener is signed policy.
  - [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md): the requester is signed.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md): a standing approval is a signed grant that waits 24 hours and whose cap the broker counts.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): what a missing sign-off does, and that new sign-offs are a way out of `blocked`.
  - [ADR-0087](0087-tiktok-posts-need-a-persons-consent.md): consent is signed.
  - [ADR-0095](0095-credential-broker.md): the broker gets its own mail login, reads the break-glass request table that only the owner login writes, and serves a break-glass enrolment page beside the withdraw route on its own listener.
- **Enforced by:** nothing yet. Planned:
  - broker tests that refuse a `public` step without a valid sign-off set, one for each attack this ADR names;
  - a database test showing that only the broker role writes the signer chain, the signed policy, the nonce ledger and withdrawals, and that the app role can't read or write the break-glass request table.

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
- **The RP ID is the hostname of the instance's public URL when its root is installed:** at the first passkey, or at a break-glass re-root.
  - WebAuthn needs HTTPS and a domain name, not an IP address.
  - **Moving to a new domain:** passkeys keep working only while the old domain serves `/.well-known/webauthn` for the new origin (Related Origin Requests); the RP ID stays the old hostname. Otherwise the break-glass CLI installs a new root, which waits like any root change, and everyone enrols again under it.

**What is signed**

- **Publish.** Each entry names:
  - the destination, the post and the channel;
  - the content hash, which the broker recomputes from the frozen revision before sending;
  - the requester: a person, or a key and its sponsor (ADR-0077);
  - whether the content is agent-written (ADR-0012);
  - the scheduled wall time, time zone and UTC offset, or `unbound` where the signed policy allows it;
  - the channels of the post's destinations when it is signed;
  - for a provider that needs consent (ADR-0087), the consent choices.

  One touch signs a batch of at most 100 entries (a tuning value).
- **Grants:** standing (ADR-0084), feed (RSS autopost), evergreen and series.
  - **Each one names:** its subject, one channel, a window, a time zone and a daily cap.
  - **No grants** on a channel whose provider needs consent or can't be published by the worker.
- **Signer entry:** a member's rights, signed by an owner.
  - **Holds:** whether they are an owner, per channel whether they may schedule, approve or both, and the address the broker sends their security notices to.
  - **Rights belong to the member, not to one key.** An entry accepted later replaces older ones for all their keys.
  - **Timing:** the parts of an entry that make someone an owner or change their address wait; its other parts apply at once. An entry that applies at once cancels the member's waiting entries, and the broker tells the people their notice went to.
- **Key:** one public key added to a member. While the member holds no key, in effect or waiting, an owner signs it; otherwise one of the member's own keys that is in effect does. A waiting key signs nothing. Removing a key is a withdrawal, and it withdraws the waiting keys it signed.
- **Policy:** per brand, and one for the workspace that covers channels without a brand (ADR-0059): the fields of ADR-0042 and ADR-0059, plus whether an approval may leave the time unbound, which brand each channel belongs to, and each channel's shortener (ADR-0058: provider, API base URL and domain). A new or changed shortener counts as a loosening.
- **Root change:** a new root, signed by the old one, or installed by the break-glass CLI (below).

**What the broker trusts**

- **Only signed statements.** It never reads policy, signers, owners, brand membership, requesters, shorteners or notice addresses from the app's tables.
  - A channel without a signed brand uses the signed workspace policy; while none is signed, it gets ADR-0059's strictest default. A member with no signed right on a channel can't sign for it; adding the right applies at once.
- **Its own clock, never a time the app reports.** A sign-off matches a destination whose scheduled time is within the reschedule tolerance of the signed time, and covers its send only until the late limit after the signed time, by the broker's clock. A grant covers only inside its window.
- **A `public` step goes out only when its destination is covered,** by either of:
  - **sign-offs** that name it, with a matching post, channel, recomputed content hash and consent, meeting the signed policy combined over the post's signed channels as ADR-0059 combines it:
    - under `none`, one member who may schedule; one who may approve when the requester is a key or the content is agent-written (ADR-0012). A person who requested the post may sign it off themselves, unless the content is agent-written. A key's sponsor is its requester (ADR-0077). For agent-written content and for a key's sponsor, the requester's own sign-off counts only where the signed policy allows self-approval;
    - under `required`, as many distinct members as the policy asks, each allowed to approve, with self-approval as the signed policy allows;
    - a member counts once;
  - **a live grant**, under ADR-0084's conditions, checked against signed statements.
- **Only the newest version counts.** A version is a destination's content hash, its channels, its requester and its time, where times within the reschedule tolerance of each other count as one. A sign-off over a version the broker accepted later ends the sign-offs over every other version of that destination, so reverting a post brings no old sign-off back. A sign-off also stops counting when the destination no longer matches it. Sign-offs over the same version add up toward the approval count.
- **A `public` step is sent again only as ADR-0095 allows.** A send again after `unconfirmed` needs a new sign-off; the broker's own retries run on the sign-offs that covered the first send.
- **Withdrawing needs no sign-off,** because refusing to publish is always safe. It covers a cancel, an unschedule, an edit, a revoked grant, a removed signer and a revoked passkey.
  - The root and the last owner leave only through a root change or the break-glass CLI.
  - A chain that once had a root never takes a new one through the app.
- **Short links (ADR-0058):** the broker calls the shortener and records the mapping itself.
- **Never signs off:** an API key, an agent, an MCP tool, a reviewer or the worker.
- **Review links:** the member who makes or updates a deciding link signs off its posts. That is the member's vote, counted once with the reviewer's (ADR-0090). A reviewer's decision is the client's agreement, never a sign-off.
  - An edit to a post in the set asks that member for a new sign-off. Until they give it, the reviewer's approval of the new version releases nothing, and the link and the app say so.

**Who may sign**

- **The signer chain belongs to the workspace,** and of the running services only the broker writes it.
- **The break-glass CLI never writes the chain itself.** It writes a request with the database owner login into a table the app role can't write, and the broker takes it as a change that waits 24 hours behind the same notices as one from the app.
  - A new root it installs needs no old root's sign-off.
  - **Its passkey is enrolled on the broker, never through the app.** The broker mails the person named a one-time link to an enrolment page it serves on its own listener (ADR-0095), at the instance's public hostname. It issues the challenge and checks the RP ID and origin against the public URL in its own config. The new key then waits 24 hours behind the usual notices.
- **The root is the owner's first passkey,** accepted on first use. The broker emails its fingerprint and Settings shows it.
- **An owner signs every signer entry and every policy change.** A person's further key is signed by one of their own keys and gets exactly that member's rights.
- **Lost every passkey:** the lost keys are withdrawn first, so the member holds none, and then an owner signs their new key. An owner who lost theirs is entered by another owner, or else by the break-glass CLI, through the broker's enrolment page. The owner who holds the root comes back only through the break-glass CLI, since without the old root's sign-off only the CLI changes the root.
- **Backup flags:** the broker stores each key's BE and BS flags. It never relies on the sign counter.

**Changes that give publishing power wait 24 hours**

- **These wait:**
  - a new key (a new member's first passkey or a further one);
  - an owner change, or a change of a notice address;
  - a root change;
  - a policy change that loosens anything;
  - every grant.

  Each takes effect 24 hours after its notices go out (below).
- **Everything else applies at once:** rights on channels, every tightening, every withdrawal, and a workspace's first root with the policy signed alongside it.
- **The broker announces each waiting change itself** at once, with its own mail login, to the owners and to the person named, at the addresses in effect. When an address changes, the old one is warned as well as the new one. It also tells a member and the owners when the member's last key is withdrawn.
- **The 24 hours start only once the broker's mail server has accepted every notice.** Until then the change keeps waiting and the broker keeps trying; it never takes effect unannounced.
- **Each notice carries a withdraw link** that the broker serves on its own public route, which can only withdraw. So a person can stop the change even while the app is compromised.
  - The link opens a confirm page, and only its confirm withdraws, so a mail scanner that opens links withdraws nothing. It works until the change takes effect.

**Rollout**

- **Release 1** ships enrolment, sign-offs in every flow and the broker in report mode: it records each publish it would refuse and refuses none.
  - It needs HTTPS, a domain name and the broker's mail login, so keys and grants can finish their 24 hours before enforcement. `doctor` checks them, and the upgrade refuses an instance without them.
  - It asks each granter to sign their live grants again, so the 24 hours pass in report mode. A grant still unsigned covers nothing from release 2.
- **Release 2** enforces.
  - A destination not covered at its claim goes to `draft` with the reason `signoff_required`, or to `blocked` with the same reason once its main item is live (ADR-0085).
  - The owner is notified. Releasing a held destination gives it a new time, and the sign-offs the policy asks for over that time release it, from `draft` or from `blocked`. That is one touch per member for each batch of up to 100.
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
- **The database owner login and the host:** whoever holds the owner login (`migrate`, `backup`, `cli`) or a shell on the host can rewrite the chain. The goal's stolen database is a copy, not that login.
- **A restore** brings the chain back as the backup held it, including keys, signers and grants withdrawn since.
- **A dishonest owner,** or one swapped owner touch, can create approvers: add members with approve rights and enrol their keys, or withdraw a member's keys and enrol one of their own in that member's name. So the approval count doesn't bind the owners. Each such key waits 24 hours behind a notice to the other owners and the member named; nothing else stops it.

## Why

GOAL.md promises that a human keeps control of what gets published. Today that promise holds only as long as the app process, its database role and its policy tables are honest. Making it cryptographic changes what a published post needs, the approval and scheduling flows, the review links and the roll-out for every existing instance. Undoing it later would void every sign-off users made.

## Rejected

- **Sign-offs only where the policy requires approval.** Policy `none` is the default of every new workspace, so the promise would hold almost nowhere.
- **An email code, or a password plus an email code, as a sign-off.** A compromised server sends the email and checks the password, so it could sign for itself.
- **A reviewer's own passkey, authorized by the email code.** It looks like a sign-off but isn't one against a compromised server, for the same reason.
- **A countersignature after the client approves.** It adds a wait after every client approval, and still couldn't prove the client's decision, which the app reports either way. Signing ahead bounds the same thing: the member's vote.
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
