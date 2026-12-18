# ADR-0096: Nothing publishes without a person's passkey sign-off

- **Status:** Proposed
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:**
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): an approval is a sign-off over the hash.
  - [ADR-0011](0011-schedule-bound-as-columns.md): a bound time is signed as wall time, zone and offset.
  - [ADR-0016](0016-client-review-links.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): a reviewer's approval needs the member's sign-off.
  - [ADR-0027](0027-frozen-scope-vocabulary.md) and [ADR-0028](0028-roles-and-the-approval-flag.md): signers and policy are signed by owners.
  - [ADR-0042](0042-approval-policy-defaults.md) and [ADR-0059](0059-approval-policy-from-the-destinations-brands.md): policy `none` still needs a sign-off, and the broker reads only signed policy.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): a channel's shortener is signed policy.
  - [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md): the requester is signed.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md): a standing approval is a standing sign-off that waits 24 hours and whose cap the broker counts.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): a missing sign-off blocks, and new sign-offs are a way out of `blocked`.
  - [ADR-0087](0087-tiktok-posts-need-a-persons-consent.md): consent is signed.
  - [ADR-0095](0095-credential-broker.md): the broker's own mail login, the break-glass request table, and its public listener on a first-level host of its own under the RP ID, which serves the withdraw links and the enrolment page for every passkey.
- **Enforced by:** nothing yet. Planned:
  - broker tests that refuse a `public` step without a valid sign-off set, one for each attack this ADR names;
  - a database test showing that only the broker role writes the signer chain, the signed policy, the nonce ledger, withdrawals, received keys, enrolment and withdraw tokens and the cap ledger, and that the app role can't read those tokens or read or write the break-glass request table.

## Decision

**Goal:** a stolen database, a stolen API key, a rogue agent or a fully compromised app process can't publish anything that no person signed off.

The broker of [ADR-0095](0095-credential-broker.md) checks every sign-off and alone can publish. This ADR fixes what is signed, who may sign and what the broker trusts; the build spec settles the rules listed at the end. The word *sign-off* is used because *signature* already names a saved text in the glossary.

**What a sign-off is**

- **A WebAuthn assertion with user verification,** over the SHA-256 of a statement in canonical JSON (ADR-0010's JCS rules) that names its kind and version, the workspace, the signer, a nonce and the fields of its kind.
- **The nonce comes from the broker,** at least 16 random bytes, accepted once and within minutes.
- **The broker stores and re-checks** the statement and the assertion itself, and accepts only origins on an exact list from its config, never a `crossOrigin` assertion.
- **The RP ID is the registrable domain** of the instance's public URL when its root is installed. The app and the broker's public listener each answer on a first-level host directly under it, so Cloudflare's free certificate covers both. `doctor` checks it; an instance on the apex moves the app to such a host first. HTTPS and a domain name are required.

**What is signed**

- **Publish:** one entry per destination, naming the destination, the post and the channel; the content hash, which the broker recomputes before sending; the requester (a person, or a key and its sponsor, ADR-0077); whether the content is agent-written (ADR-0012); the scheduled wall time, zone and offset, or `unbound` where the signed policy allows it; the channels of the post's destinations; and the consent choices where the provider needs consent (ADR-0087). One touch signs a batch of at most 100 entries.
- **Standing sign-offs:** a standing approval (ADR-0084), or the cover for a feed, an evergreen pool or a series. Each names its subject, one channel, a window of at most 90 days, a time zone and a daily cap. None on a channel whose provider needs consent.
- **Signer entries:** a member's rights per channel, whether they are an owner, and the address the broker sends their security notices to.
- **Keys:** a public key added to a member, only one that arrived on the broker's own enrolment page for that member. An owner signs it while the member holds no key; otherwise one of the member's keys in effect does. A waiting key signs nothing, and a key that was ever withdrawn or retired is never accepted again.
- **Policy:** per brand and one for the workspace (ADR-0059): the fields of ADR-0042 and ADR-0059, whether an approval may leave the time unbound, the reschedule tolerance, which brand each channel belongs to, and each channel's shortener with a fingerprint of its key.
- **Root changes:** signed by the old root, or requested through the break-glass CLI. A chain that once had a root never takes a new one through the app without the old root's sign-off.

**What the broker trusts**

- **Only signed statements.** It never reads policy, signers, owners, brand membership, requesters, shorteners or notice addresses from the app's tables. While no policy is signed, ADR-0059's strictest default applies.
- **Only its own clock.** A sign-off covers a send only near its signed time, within the reschedule tolerance and the late limit, never early. A standing sign-off covers only inside its window and daily cap.
- **A `public` step goes out only when its destination is covered,** by either:
  - sign-offs that match its post, channel, recomputed content hash and consent, and meet the approval count of the signed policy combined over the post's channels as ADR-0059 combines it:
    - under `none`, one member who may schedule, or one who may approve when the requester is a key or the content is agent-written;
    - under `required`, as many distinct members as the policy asks, each allowed to approve;
    - self-approval, by the requester or a key's sponsor, counts only where the signed policy allows it, and a member counts once;
  - or a live standing sign-off, under ADR-0084's conditions, checked against signed statements.
- **Sign-offs over the same version add up toward the count.** A newer version ends the sign-offs over every other version, a move within the reschedule tolerance keeps them, and adding a destination to the post ends them.
- **A send again after `unconfirmed` needs a new sign-off;** the broker's own retries run on the sign-offs that covered the first send.
- **Never signs off:** an API key, an agent, an MCP tool, a reviewer or the worker. On a review link, the member who makes or updates it signs off its posts; the reviewer's decision is the client's agreement, never a sign-off, and an edit asks the member for a new one.
- **Withdrawing needs no sign-off and applies at once:** a cancel, an unschedule, an edit, a revoked standing sign-off or passkey, or a removed member who isn't an owner. Removing an owner needs another owner's signed entry.
- **A destination not covered at its claim** goes to `draft` with the reason `signoff_required`, or to `blocked` once its main item is live (ADR-0085). New sign-offs release it.

**Who may sign**

- **Only the broker writes the signer chain.** The root is the owner's first passkey, trusted on first use; the broker mails its fingerprint and Settings shows it.
- **An owner signs every signer entry and every policy change.** A member's further key is signed by one of their own keys.
- **Every passkey is enrolled on the broker's own page and host,** which the app never serves, through a one-time link the broker mails to the person's notice address in effect. The app never sees the link. For a break-glass request, the link goes to the address the request sets.
- **The break-glass CLI never writes the chain.** It writes a request into a table the app can't read or write, and the broker treats it like a request from the app.

**Changes that give power wait 24 hours**

- **These wait:** a new key, making someone an owner, a changed notice address, a root change other than a workspace's first root, a policy change that loosens anything, and every standing sign-off. Everything else applies at once.
- **The wait starts only once the broker's own notice has reached an owner** who didn't sign the change, at an address already in effect. The broker sends it with its own mail login to the owners and the person named. Losing owner status or a right is announced too.
- **Each notice carries a withdraw link** served on the broker's own host, so a person can stop the change even while the app is compromised. Only the link's confirm page withdraws.
- **Every workspace keeps a way out:** a solo owner, a dead mailbox and a break-glass request each end in a stated outcome, never a change that waits forever.

**Rollout**

- **Release 1** ships enrolment, sign-offs in every flow and the broker in report mode, which records each publish it would refuse and refuses none.
  - It needs HTTPS, a domain name, the broker's own host and its mail login; the upgrade refuses an instance without them.
  - It asks for everything release 2 would refuse: signed entries and keys for existing members, standing approvals signed again, a standing sign-off for each active feed, evergreen pool and series (where an API key owns it, a standing approval from a member ADR-0084 allows to grant one), and sign-offs for destinations already scheduled. `doctor` lists what is missing.
- **Release 2** enforces. An instance can't skip release 1.

**Left to the build spec,** each with its event × outcome table before any code:
- **versions:** what one is, and how `unbound` and bound sign-offs, a move within the tolerance and a tightened tolerance combine;
- **consent:** which choices the broker sends, and how sign-offs with different choices count (ADR-0087);
- **time:** the late limit, the skew allowance, how windows and daily caps are counted, and tzdata against `tz_recompute`;
- **standing sign-offs:** who may sign each kind, and how ADR-0084's live conditions are checked from signed statements;
- **keys:** revoking a key or the root's key, what stays of what it signed, and the enrolment link's lifetime;
- **existing workspaces:** which owner becomes the root at release 1, and from which address;
- **notice delivery:** when a notice counts as reached, failing or rejected mail, the solo and two-owner cases, and an address's lifecycle;
- **break-glass:** requests, re-roots, and moving to a new domain;
- **spending:** when a sign-off is spent across a destination's items (ADR-0055) and its retries;
- **flows:** enrolment, notices and withdraw links.

**What it doesn't cover**
- **A server compromised while someone signs** can show one text and get a sign-off over another, because a passkey prompt shows the site, not what is signed. One touch publishes at most one batch; anything that gives power waits behind a notice. The approval page's integrity (strict CSP, Trusted Types, the shipped bundle) is the trust boundary.
- **The first owner passkey is trusted on first use.**
- **The notice mailbox:** whoever reads a member's notice mail can enrol a key in their name. A sign-off and the 24-hour wait still bound it.
- **Standing sign-offs are blind to content:** a compromised app can publish anything up to one's daily cap on its channel.
- **The RP ID is the whole domain:** another site under it can ask a person for a passkey touch; the broker's origin list refuses what it gets.
- **Media:** a rendition a provider fetches by URL is not bound.
- **The app can still** drop a withdrawal sent through it, withdraw what nobody asked to withdraw, and misreport a reviewer's decision, which the member's sign-off still bounds.
- **The database owner login and the host:** whoever holds the owner login or a shell on the host can rewrite the chain, and a restore brings the chain back as the backup held it.
- **A dishonest owner,** or one swapped owner touch, can create approvers. Each new key waits 24 hours behind a notice to an owner who didn't sign it; a solo owner warns only themselves.

## Why

GOAL.md promises that a human keeps control of what gets published. Today that promise holds only as long as the app process, its database role and its policy tables are honest. Making it cryptographic changes what a published post needs, the approval and scheduling flows, the review links and the roll-out for every existing instance. Undoing it later would void every sign-off users made.

Every standing sign-off waits 24 hours, so a newly trusted agent publishes nothing for its first day, a new instance's first agent run included (GOAL outcome 3). That wait is what stops one swapped touch from handing an agent power unannounced, so it has no exception.

## Rejected

- **Sign-offs only where the policy requires approval.** Policy `none` is the default of every new workspace, so the promise would hold almost nowhere.
- **An email code, or a password plus an email code, as a sign-off.** A compromised server sends the email and checks the password, so it could sign for itself.
- **A reviewer's own passkey, authorized by the email code.** It looks like a sign-off but isn't one against a compromised server, for the same reason.
- **A countersignature after the client approves.** It adds a wait after every client approval, and still couldn't prove the client's decision, which the app reports either way. Signing ahead bounds the same thing: the member's vote.
- **The content hash alone as the challenge, or a nonce from the app.** WebAuthn requires an unguessable challenge from the relying party, and either would let an old sign-off be replayed.
- **A statement without the destination.** A copied destination would inherit a cancelled one's sign-off.
- **Rules, owners, brands, requesters or notice addresses read from the app's tables.** A compromised app could add a signer, loosen the policy or redirect the warnings.
- **The 24-hour wait without a withdraw route that bypasses the app,** or withdrawals through the server CLI only. A long compromise, or anyone without shell access, would get the warning and be unable to act on it.
- **The broker's pages on the app's origin, or on a host under the app's.** A compromised app takes a same-origin page with a service worker, and a deeper host gets no free certificate on Cloudflare.
- **Every change waits, including setup and rights for existing keys.** A rights change publishes nothing without that person's own sign-off, and an instant setup protects nothing less.
- **Enforcement from the first release, or a grace date.** Scheduled posts would be missed, or a known hole would stay open until the date.

## Revisit when

- browsers ship a WebAuthn extension that shows the signed text to the person;
- MCP clients bind agent tokens to a key (DPoP), so the broker could check that a key really asked for a post under a standing approval;
- a native approval app is planned;
- teams need admins, not only owners, to sign people in.
