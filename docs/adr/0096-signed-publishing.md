# ADR-0096: Nothing publishes without a person's passkey sign-off

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Amends:**
  - [ADR-0010](0010-per-destination-content-hash-and-canonicalisation.md): an approval is a sign-off over the hash.
  - [ADR-0011](0011-schedule-bound-as-columns.md): a bound time is signed, as wall time, zone and offset; tzdata updates still void nothing, and the broker snapshots the reschedule tolerance when it accepts a sign-off.
  - [ADR-0016](0016-client-review-links.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): a reviewer's approval needs the member's sign-off, and an edit in a deciding link's set needs a new one.
  - [ADR-0027](0027-frozen-scope-vocabulary.md) and [ADR-0028](0028-roles-and-the-approval-flag.md): signers and policy are signed by owners.
  - [ADR-0042](0042-approval-policy-defaults.md) and [ADR-0059](0059-approval-policy-from-the-destinations-brands.md): policy `none` still needs a sign-off, and the broker reads only signed policy.
  - [ADR-0058](0058-short-links-swapped-in-at-the-first-claim.md): the broker makes the swap, and a channel's shortener is signed policy.
  - [ADR-0077](0077-key-sponsor-is-the-requester-for-self-approval.md): the requester is signed.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md): a standing approval is a standing sign-off that waits 24 hours and whose cap the broker counts.
  - [ADR-0085](0085-a-partly-published-destination-that-loses-its-standing-cover-is-blocked.md): what a missing sign-off does, and that new sign-offs are a way out of `blocked`.
  - [ADR-0087](0087-tiktok-posts-need-a-persons-consent.md): consent is signed.
  - [ADR-0095](0095-credential-broker.md): the broker gets its own mail login, reads the break-glass request table that only the owner login writes, and its public listener answers on a first-level host of its own under the RP ID, which the app never serves. Besides withdrawing, that listener serves the enrolment page for every passkey, reached only through a one-time link that expires within hours, with a rate limit on every request.
- **Enforced by:** nothing yet. Planned:
  - broker tests that refuse a `public` step without a valid sign-off set, one for each attack this ADR names;
  - a database test showing that only the broker role writes the signer chain, the signed policy, the nonce ledger, withdrawals, received keys, enrolment and withdraw tokens and the cap ledger, and that the app role can't read those tokens or read or write the break-glass request table.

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
- **The broker stores the statement and the raw assertion,** and re-checks them itself against the stored public key and the RP ID recorded with the key.
  - **Origins:** the assertion's `clientDataJSON.origin` must be on an exact list from the broker's config: the app's origin and the origins listed for Related Origin Requests after a move. The broker's own origin is accepted only for enrolment (below), never for a sign-off. A `crossOrigin` assertion is refused. This check, not the nonce, is what keeps another site under the RP ID from making a sign-off.
- **The RP ID is the registrable domain of the instance's public URL when its root is installed** (`example.com` for `kronaut.example.com`): at the first passkey, or at a break-glass re-root.
  - WebAuthn needs HTTPS and a domain name, not an IP address.
  - When the root is installed, the app and the broker's public listener each answer on a first-level host directly under the RP ID, so Cloudflare's free certificate covers both. `doctor` checks it. An instance on the apex, or on a name with no first-level host of its own, moves the app to such a host first; `doctor` says so before the upgrade refuses.
  - **Moving to a new domain:** passkeys keep working only while the operator serves `/.well-known/webauthn` on the old domain, listing the new app and broker origins (Related Origin Requests); the RP ID stays the old domain. Otherwise the break-glass CLI installs a new root, which waits like any root change, and everyone enrols again under it. A browser without Related Origin Requests can't sign after a move until that re-root; `doctor` says so before a move.
  - **When a root with a different RP ID takes effect,** every key under the old RP ID is retired: it signs nothing more. Unlike a revoked passkey, a retired key keeps the sign-offs the broker already accepted from it, so a move holds no scheduled post. Signer entries, policy and standing sign-offs stay in effect, and each member enrols as a member who holds no key.

**What is signed**

- **Publish.** Each entry names:
  - the destination, the post and the channel;
  - the content hash, which the broker recomputes from the frozen revision before sending;
  - the requester: a person, or a key and its sponsor (ADR-0077);
  - whether the content is agent-written (ADR-0012);
  - the scheduled wall time, time zone and UTC offset, or `unbound` where the signed policy allows it. The broker turns the wall time and zone into an instant under its current tzdata; the offset only picks between repeated wall times, so a tzdata update ends no sign-off;
  - the channels of the post's destinations when it is signed. Cancelling or removing a sibling destination leaves the entry matching, since a smaller set can only keep or loosen the combined policy; adding one ends it;
  - for a provider that needs consent (ADR-0087), the consent choices.

  One touch signs a batch of at most 100 entries (a tuning value).
- **Standing sign-offs:** a standing approval (ADR-0084), and the cover for a feed (RSS autopost), an evergreen pool or a series.
  - **Each one names:** its subject, one channel, a window, a time zone and a daily cap. Every kind's window ends at most 90 days after it is signed, as ADR-0084 sets for standing approvals.
  - **No standing sign-offs** on a channel whose provider needs consent or can't be published by the worker.
- **Signer entry:** a member's rights, signed by an owner.
  - **Holds:** whether they are an owner, per channel whether they may schedule, approve or both, and the address the broker sends their security notices to.
  - **Rights belong to the member, not to one key.** An entry accepted later replaces older ones for all their keys.
  - **Timing:** the parts of an entry that make someone an owner or change their address wait; its other parts apply at once. The address in a member's first accepted entry ever applies at once with it; every later address waits, including one in an entry that adds the member back. An entry that applies at once cancels the member's waiting entries, and the broker tells the people their notice went to.
- **Key:** one public key added to a member. While the member holds no key, in effect or waiting, an owner signs it; otherwise one of the member's own keys that is in effect does. The broker accepts a Key statement, or a root change, only over a public key that arrived on its own enrolment page for that member (below), so the app can't put its own key in. For a root change, that member is the owner who becomes the root holder. A waiting key signs nothing. Removing a key is a withdrawal, and it withdraws the waiting keys it signed.
- **Policy:** per brand, and one for the workspace that covers channels without a brand (ADR-0059): the fields of ADR-0042 and ADR-0059, plus whether an approval may leave the time unbound.
  - **The workspace policy also holds** which brand each channel belongs to, at most one, and each channel's shortener (ADR-0058: provider, API base URL, domain, and a fingerprint of the key the broker holds for it, so the account is bound too).
  - **A change loosens** when it makes any channel's combined policy looser, or gives it a new or changed shortener. Moving a channel to another brand or to none is judged the same way.
  - **Order:** changes to the same policy take effect in the order the broker accepted them, so an older waiting change never overwrites a newer one. A statement that applies at once cancels the waiting changes to the same policy, and the broker tells the people their notice went to.
- **Root change:** a new root, signed by the old one, or installed by the break-glass CLI (below).

**What the broker trusts**

- **Only signed statements.** It never reads policy, signers, owners, brand membership, requesters, shorteners or notice addresses from the app's tables.
  - A channel without a signed brand uses the signed workspace policy; while none is signed, it gets ADR-0059's strictest default. A member with no signed right on a channel can't sign for it; adding the right applies at once.
- **Its own clock, never a time the app reports.** A sign-off matches a destination whose scheduled time is within the reschedule tolerance of the signed time, as the signed policy set it when the broker accepted the sign-off; a later loosening doesn't widen it. By the broker's clock, it covers a send only from the signed time minus that tolerance and a small skew allowance, until the late limit after the signed time, so a post can't go out early either. A standing sign-off covers only inside its window.
- **A `public` step goes out only when its destination is covered,** by either of:
  - **sign-offs** that name it, with a matching post, channel, recomputed content hash and consent, meeting the signed policy combined over the post's signed channels as ADR-0059 combines it:
    - under `none`, one member who may schedule; one who may approve when the requester is a key or the content is agent-written (ADR-0012). A person who requested the post may sign it off themselves. A key's sponsor is its requester (ADR-0077). For agent-written content and for a key's sponsor, the requester's own sign-off counts only where the signed policy allows self-approval;
    - under `required`, as many distinct members as the policy asks, each allowed to approve, with self-approval as the signed policy allows;
    - a member counts once;
  - **a live standing sign-off**, under ADR-0084's conditions, checked against signed statements.
- **Only the newest version counts.** A version is a destination's content hash, its channels (as the publish entry above treats them), its requester and its time, where times within the reschedule tolerance of each other count as one. An `unbound` sign-off belongs to the same version as any bound time with the same hash, channels and requester, so a later bound sign-off adds to it. A sign-off over a version the broker accepted later ends the sign-offs over every other version of that destination, so reverting a post brings no old sign-off back. A sign-off also stops counting when the destination no longer matches it. Sign-offs over the same version add up toward the approval count.
- A send again after `unconfirmed` needs a new sign-off; the broker's own retries run on the sign-offs that covered the first send.
- **Withdrawing needs no sign-off,** because refusing to publish is always safe. It covers a cancel, an unschedule, an edit, a revoked standing sign-off, a removed signer who isn't an owner, and a revoked passkey other than the root's. A withdrawal through the break-glass CLI also applies at once, which is the way out once a notice's link has expired and the app is suspect.
  - **Removing an owner is not a withdrawal:** it needs another owner's signed signer entry, and then applies at once. So the app alone can't take away the owners who would be warned.
  - The root and the last owner leave only through a root change or the break-glass CLI.
  - A chain that once had a root never takes a new one through the app without the old root's sign-off.
- **Short links (ADR-0058):** the broker calls the shortener and records the mapping itself.
- **Never signs off:** an API key, an agent, an MCP tool, a reviewer or the worker.
- **Review links:** the member who makes or updates a deciding link signs off its posts. That is the member's vote, counted once with the reviewer's (ADR-0090). A reviewer's decision is the client's agreement, never a sign-off.
  - An edit to a post in the set asks that member for a new sign-off. Until they give it, the reviewer's approval of the new version releases nothing, and the link and the app say so.

**Who may sign**

- **The signer chain belongs to the workspace,** and of the running services only the broker writes it.
- **The break-glass CLI never writes the chain itself.** It writes a request with the database owner login into a table the app role can't read or write, and the broker takes it as one from the app: a change that gives power waits 24 hours behind the same notices, and a withdrawal applies at once.
  - A new root it installs needs no old root's sign-off.
  - Its passkey is enrolled on the broker's page like any other (below). For a re-root, the page checks the RP ID against the one the request carries: the registrable domain of the public URL when the CLI wrote it.
- **Every passkey is enrolled on the broker, never through the app:** a member's first key and further ones, the root, and keys entered through the break-glass CLI.
  - **The link:** the broker mails the person a one-time link, at their notice address in effect, to an enrolment page it serves on its own listener (ADR-0095) and host (above), which the app never serves. The app can ask for a link but never sees it, so it can't enrol a key of its own in someone's name. For a workspace's first root, the address is the one the owner gives at setup, trusted on first use like the key. For a break-glass request, the link goes to the address the request sets, since whoever holds the owner login can rewrite the chain anyway.
  - **The page:** a separate origin keeps the app's scripts and service workers off it; it keeps no cookie state, and only the one-time token in the link authorizes it. The broker issues the challenge, checks the origin against its own host from its config and the RP ID against the chain's, and keeps the public key it received. A received key is bound once an accepted Key statement, root change or break-glass request names it. Until then it expires with its link (a lifetime the build spec sets) and a change of the member's address voids it; a break-glass request's own address change doesn't void the key it names.
  - **The sign-off:** the Key statement an owner or the member then signs names that key, as the broker received it. Each received key is used in one Key statement at most, and a key that was ever withdrawn or retired is never accepted again. The new key waits 24 hours behind the usual notices, except a workspace's first root, which applies at once.
- **The root is the owner's first passkey,** enrolled on the broker's page and accepted on first use. The broker emails its fingerprint and Settings shows it.
- **An owner signs every signer entry and every policy change.** A person's further key is signed by one of their own keys and gets exactly that member's rights.
- **Lost every passkey:** the lost keys are withdrawn first, so the member holds none, and then an owner signs their new key. An owner who lost theirs is entered by another owner, or else by the break-glass CLI, through the broker's enrolment page. The owner who holds the root comes back only through the break-glass CLI, since without the old root's sign-off only the CLI changes the root.
- **Backup flags:** the broker stores each key's BE and BS flags. It never relies on the sign counter.

**Changes that give publishing power wait 24 hours**

- **These wait:**
  - a new key (a new member's first passkey or a further one);
  - making someone an owner, or a change of a notice address;
  - a root change;
  - a policy change that loosens anything;
  - every standing sign-off.

  Each takes effect 24 hours after its notice reaches an owner (below).
- **Everything else applies at once:** rights on channels, every tightening, every withdrawal, removing an owner (signed by another owner), and a workspace's first root with the policy signed alongside it.
- **The broker announces each waiting change itself** at once, with its own mail login, to the owners and to the person named, at the addresses in effect. When an address changes, the old one is warned as well as the new one. It also tells a member and the owners when the member's last key is withdrawn.
- **Losing owner status or a right is announced too,** at once, to the person and the owners.
- **No change that gives power takes effect unannounced.** Its 24 hours start only once its notice has reached an owner who didn't sign it, or the signer where no other owner exists.
  - **Reached** means at an address already in effect when the broker accepted the change, never one the change itself sets.
  - **A break-glass request is the exception:** it may take effect behind a notice to the address it sets, since whoever holds the database owner login can rewrite the chain anyway (below).
- **Every workspace keeps a way out:** a solo owner, a dead mailbox and a break-glass request (which has no signer) each end in a stated outcome, never a change that waits forever or an owner locked out for good. The build spec's event × outcome table settles how (below).
- **Each notice carries a withdraw link** that the broker serves on its own public listener and host, which the app never serves. Cloudflare Access bypasses that host, since people open the links from mail; the one-time token, its expiry and the rate limit guard it. So a person can stop the change even while the app is compromised.
  - The link opens a confirm page, and only its confirm withdraws, so a mail scanner that opens links withdraws nothing. It works until the change takes effect.

**Rollout**

- **Release 1** ships enrolment, sign-offs in every flow and the broker in report mode: it records each publish it would refuse and refuses none.
  - It needs HTTPS, a domain name, the broker's own host and its mail login, so keys and standing sign-offs can finish their 24 hours before enforcement. `doctor` checks them, and the upgrade refuses an instance without them.
  - It asks for everything that release 2 would refuse, so the 24 hours pass in report mode:
    - the owners, to sign an entry for each existing member; each member, to enrol a passkey; and the owners, to sign each member's first key;
    - each member who gave a standing approval, to sign it again;
    - for each active feed, evergreen pool and series, one standing sign-off per channel: from the person who owns it, or, where an API key owns it, a standing approval for the key from a member ADR-0084 allows to grant one;
    - the sign-offs for each destination scheduled before release 1.
  - `doctor` and the release-2 upgrade list the members without a signed entry or a key, and the destinations and automations still not covered. A standing approval or automation still unsigned covers nothing from release 2.
- **Release 2** enforces.
  - A destination not covered at its claim goes to `draft` with the reason `signoff_required`, or to `blocked` with the same reason once its main item is live (ADR-0085).
  - The owner is notified. Releasing a held destination gives it a new time, and the sign-offs the policy asks for over that time release it from `draft`. That is one touch per member for each batch of up to 100. A `blocked` destination keeps its time (ADR-0085); new sign-offs over its remaining items release it.
- **No skipping:** an instance can't go from before release 1 straight to release 2.

**What the build spec settles** (with its event × outcome table)
- **Time rules:**
  - the late limit after a signed time, and a small skew allowance at the early edge;
  - how a standing sign-off's window and daily cap are counted by the broker's clock;
  - the gap rule, and how the broker's tzdata lines up with the pipeline's `tz_recompute` after an upgrade.
- **Notice delivery:** when a notice counts as reaching an owner (accepted, or an address the owner confirmed), mail rejected for good or failing, the two-owner and solo cases, address changes, break-glass requests, and what `doctor` and the app show for each.
- **Standing sign-off checks:** how ADR-0084's live conditions are checked from signed statements, including when its signer loses a right.
- **Spending:** when a sign-off is spent across a destination's items (ADR-0055) and its retries.
- **Enrolment UX:** the flows for enrolment, notices and withdraw links.
- **Versions:** how a tightened reschedule tolerance applies to sign-offs already accepted.
- **Consent:** which choices the broker sends, and how sign-offs with different choices count (ADR-0087).
- **Standing sign-off renewal and signers:** renewing before the window ends, and who may sign each kind.
- **"Publish now":** how an entry without a scheduled time is signed.
- **Keys:** revoking a key or the root's key, and what stays of what it signed.
- **Existing workspaces:** which owner becomes the root at release 1, and from which address.
- **Releasing `blocked`:** which time the sign-offs over a blocked destination's remaining items name, since its own time may be past the late limit.

**What it doesn't cover**
- **A server compromised while someone signs:**
  - It can show one text and get a sign-off over another, because a passkey prompt shows the site, not what is signed.
  - Such a touch publishes at most one batch at once. Anything that gives power waits 24 hours behind a notice the person can act on.
  - The approval page's integrity (strict CSP, Trusted Types, the shipped bundle) is the trust boundary.
- **The first owner passkey is trusted on first use.**
- **The notice mailbox:** whoever reads a member's notice mail can enrol a key in their name. An owner's or the member's own sign-off and the 24-hour wait still bound it.
- **Standing sign-offs are blind to content:** a compromised app can publish anything up to one's daily cap on its channel.
- **The RP ID is the whole domain:** another site the operator runs under it can ask a person for a passkey touch. The broker's exact origin list refuses what it gets.
- **Media:** a rendition a provider fetches by URL is not bound. The broker checks only the bytes it reads.
- **The app can still:**
  - drop a withdrawal sent through it, which is why the notice links and the break-glass CLI bypass it;
  - withdraw changes nobody asked to withdraw, a denial that never publishes;
  - misreport a reviewer's decision, which the member's sign-off still bounds.
- **The database owner login and the host:** whoever holds the owner login (`migrate`, `backup`, `cli`) or a shell on the host can rewrite the chain. The goal's stolen database is a copy, not that login.
- **A restore** brings the chain back as the backup held it, including keys, signers and standing sign-offs withdrawn since.
- **A dishonest owner,** or one swapped owner touch, can create approvers: add members with approve rights and enrol their keys, or withdraw a member's keys, redirect their notice address and enrol one of their own in that member's name. So the approval count doesn't bind the owners. Each such key waits 24 hours, gated by a notice to an owner who didn't sign it; the member named is told too, but doesn't gate the wait. A solo owner warns only themselves. Removing other owners needs a signed touch and applies at once, with a notice to each; after that, the owners left are the ones told. Nothing else stops it.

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
