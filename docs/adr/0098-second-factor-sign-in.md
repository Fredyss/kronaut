# ADR-0098: People sign in with a passkey, or a password plus a second factor

- **Status:** Accepted
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0028](0028-roles-and-the-approval-flag.md): re-authentication uses the second factor, and changes that give lasting access need it too. The 12 hours for approving a post stay.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md): two global tables and three entry points join the lists, three existing entry points change, and the app may update more columns on `sessions` and `users`.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): granting a standing approval and making any review link need the shorter window below; for the first and for a deciding link it replaces 12 hours.
  - [ADR-0095](0095-credential-broker.md) and [ADR-0096](0096-signed-publishing.md): "every passkey" enrolled on the broker means every sign-off passkey. A sign-in passkey is a different key and is enrolled in the app. Clearing a person's factors from the `cli` container is a third named exception to ADR-0095's rule for that container.
- **Enforced by:** nothing yet. Planned:
  - database tests that a password alone opens no full session for a member who needs a second factor, and that a password reset removes no factor;
  - a route test that fails for a route that changes something under an action outside the grantable scopes and neither asks for recent authentication nor is a named exemption, plus tests for evergreen pools, for scheduling with a repeat, for resuming a series and for the person's own password, address and factors;
  - a test that a request which stops something and also edits or resumes it still needs recent authentication;
  - a database test that both the import and `instance_mark_restored()` end every session;
  - TEN-04 to TEN-07 in `packages/db/test/privileges.sql` for the new tables and function.

## Decision

**Goal:** a leaked or phished password doesn't open an account that can publish, approve or change settings.

**Signing in**

- **Two ways lead to a full session:** a passkey with user verification, or a password plus a second factor. The second factor is a TOTP code or a single-use recovery code.
- **Email is never a factor.** No mailed code or link signs a person in.
- **Who must have a second factor:** owners, admins, editors, everyone with `can_approve`, and instance admins. A passkey counts as one. The rule is read live over all of a person's workspaces. For contributors, viewers and clients it is optional; once they set one up, it is always asked.
- **A session records how it was opened.** A session that doesn't meet the rule may only finish enrolment or sign out. A session from before the upgrade counts as password only.
- **Cloudflare Access doesn't count as a factor,** because its identity isn't matched to the user.
- **Not affected:** API keys, OAuth grants and reviewers. The session lifetime stays 7 days idle and 30 days in total.

**The first factor**

- **A password alone never enrols it.** A new account enrols from its one-time setup link. An existing account needs its password and a one-time link, mailed to its address, or printed by the CLI. The CLI prints one for any account, so a dead mailbox locks nobody out. The link gives the right to enrol only to the browser that opens it, after the password is entered there, never to the session that asked for it.
- **Further factors** need recent authentication with one the person already has, or the recovery path below.
- **Recovery codes** are made with the first factor, shown once and stored only as HMACs. Removing or replacing a factor makes a new set and voids the old one. Removing the last factor deletes the codes and makes no new set: codes alone never count as a factor being set up.

**The sign-in passkey**

- **Its RP ID is the exact host of `KRONAUT_PUBLIC_URL`,** not the registrable domain ADR-0096 uses. So on a host below the registrable domain, the browser never offers one key for the other's purpose.
- **The two kinds stay apart on an apex host too,** where both RP IDs are the same: each has its own user handle, so neither overwrites the other, and a sign-off request lists only sign-off keys. ADR-0096 makes an apex instance move to a first-level host first, which ends its sign-in passkeys, so the app warns on an apex host before one is enrolled.
- **It never signs off a post,** and the broker never accepts it.
- **Moving to another host ends it.** Each key is stored with its RP ID, and only a key for the current host counts as a factor. The person then signs in with a password and a TOTP or recovery code, and enrols a new one. An account whose only factors are for another host is never treated as one without a second factor: a password alone still opens nothing, and without a recovery code only the CLI helps.

**Recent authentication**

- **Needed within the last 10 minutes** (a tuning value) for every change a session makes under an action outside ADR-0027's 15 grantable scopes, and for:
  - starting an evergreen pool, and starting or resuming a series, which keep acting after the session ends;
  - the person's own password, address and factors.
- **The rule is the default, not a list of features.** So it covers channels and their brand and signature, saved texts, feeds, the shortener, keys, agents, webhooks, provider apps, members, policy, standing approvals and every review link, and a new setting falls under it from the start. An exemption is named in one file with its reason, and a test fails for any other route without the check. The OAuth callback of a channel connect is one: the check at the start of the connect covers it for as long as its pending state lives.
- **Exempt from the start:** approving a post, which keeps its 12 hours, taking access away and stopping something, both below.
- **With what:** a passkey, or the password plus a TOTP code. Only a person without a second factor uses the password alone.
- **A recovery code** with the password counts for one thing only: enrolling or replacing the person's own factor. A sign-in with one opens a full session but starts neither the 10-minute window nor the 12 hours for approving.
- **Changing the address** needs a second factor to be set up already. Otherwise a password alone could move the enrolment link to another mailbox. The new address applies only once the person confirms it on the page that a one-time link sent to it opens. That link lives for an hour at most (a tuning value). A password reset or change, a factor change, a CLI clear, a newer request or a confirmed cancel from the link in the notice to the old address voids it. Opening either link changes nothing, so a mail scanner neither applies nor cancels a change. Where mail isn't set up, only the CLI changes an address.
- **Never needed to take access away:** revoking a key or agent, disconnecting a channel or signing out. **Nor to stop something:** ending a series, taking a post out of an evergreen pool, pausing or deleting a feed, disabling or deleting a webhook. This covers only a request that does nothing else: one that also edits or resumes needs recent authentication, even on the same route. Removing one's own factor does need it.

**Getting back in**

- **A mailed password reset** is only for an account that has a second factor. Any other account gets its reset link from the CLI, because the mailbox would otherwise supply both the password and the enrolment link.
- **A reset** sets a password and ends every session. It never removes a factor and never signs the person in. At the next sign-in the person is shown the API keys and agents they sponsor, to keep or revoke. Someone who may not revoke them (ADR-0070) is told to ask an owner or admin.
- **Someone who lost every factor** goes to the operator. Only the break-glass CLI clears them, through an operator-only function that works with or without ADR-0095's broker. ADR-0096's 24-hour wait doesn't apply, because a sign-in factor gives no power to sign off. The command ends every session and prints a new one-time link. No owner or admin can do it for another member in the app.
- **Enrolling the first factor, or removing or replacing one,** ends the person's other sessions, so a stolen device or a thief with the password is out at once. This holds from release 1.
- **The last factor** of a person who must have one can be replaced, not removed.
- **Every change** of password, address or factor is mailed to the person where mail is set up. An address change is mailed to the old address too.

**Guessing**

- **Wrong passwords count per account and client address together,** also for addresses no account has. A looser count per account catches guessing from many addresses. Where the client address is unknown, only the count per account applies.
- **Wrong second factors count per account,** and only after a correct password, so an outsider can't run that count up. The person is mailed after 5 wrong codes, since someone else may know the password. After 100 wrong codes in a row, TOTP is switched off for the account and the person is mailed again. A full sign-in resets the count, so the early mail is what warns the person of an attacker who waits for that. A passkey sign-in, a recovery code or the CLI switches it back on. Wrong recovery codes count the same way, and then only a passkey, TOTP or the CLI helps. A switched-off factor still counts as set up everywhere: it never turns the account into one without a second factor.
- **The wait grows to a cap of about a minute** and, for a password, never becomes a permanent lock. It never holds up a passkey sign-in or a session that is already open, where the limit of five failures stays.
- **A newly enrolled factor starts with a clean count.**
- **A TOTP code works once.**

**Database** (ADR-0056's lists)

| Object | `kronaut_app` |
|---|---|
| `user_passkeys` | own rows only: `SELECT`, `INSERT`, `UPDATE` (name, sign counter, backup state, last use), `DELETE` |
| `user_recovery_codes` | own rows only: `SELECT`, `INSERT`, `UPDATE` (used at), `DELETE` |
| `sessions` | as today, plus `UPDATE` of how the session was authenticated and until when it may enrol a factor |
| `users` | as today, plus `UPDATE` of the failure counts, of when TOTP or recovery codes were switched off, and of a pending address change with its link's HMAC and expiry |
| `auth_lookup_passkey` | `EXECUTE`: from a credential id to the user id and public key, before the actor is known |
| `auth_login_lookup`, `auth_lookup_session` | the first also takes the current RP ID and returns whether the account has a second factor that counts, only factors that are switched off or for another host, or none; the second also returns how the session was opened |
| `instance_mark_restored` | no grant, as today; it now also deletes every session |

`kronaut_operator` gets `EXECUTE` on two new functions and no grant on the tables. The new functions:

- `second_factor_missing` takes the current RP ID and returns the id and address of each member who must have a second factor and has none that counts for the current host. The CLI adds instance admins from its config.
- `second_factor_clear` deletes one person's passkeys, recovery codes, TOTP seed, sessions, failure counts and switched-off marks, voids a pending address change, and writes a `security_events` row.

The TOTP seed stays sealed (ADR-0021). The app checks codes until ADR-0095's broker exists; then the broker does.

**Rollout:** release 1 ships enrolment and asks for it, and the CLI lists who still lacks a second factor. Release 2 enforces it.

**What it doesn't cover**

- **A compromised app process or a stolen live session.** ADR-0096 bounds what the first may publish. Recent authentication keeps the second from gaining lasting access, but it can still do what needs none, such as scheduling a post under policy `none`. That includes editing the next post of a running series, whose text later posts copy. A session stolen within those 10 minutes can gain lasting access too.
- **A restore** brings back factors, used recovery codes and TOTP seeds as the backup held them. It brings back old passwords too. Every restore ends every session: the import does it itself, also for a backup older than this change, and `instance_mark_restored()` does it for a point-in-time restore. The CLI tells the operator to have people check their factors and change a password that leaked since.
- **A TOTP code can be phished** in real time. Only the passkey resists that, so the app offers it first.

## Why

One password guards every channel a client connected. Enrolled keys, the RP ID and the recovery promise are costly to change: a new RP ID voids every passkey, and a weaker recovery path would undo the factor for everyone. ADR-0096's passkeys can't serve here, because they wait for a broker that isn't built and a sign-in must not double as a sign-off.

NIST SP 800-63B-4 rules out email as an out-of-band factor and asks for a phishing-resistant option at this level. OWASP's passkey guide asks for the narrowest stable domain as RP ID, and warns that an account is only as strong as its weakest recovery route ([NIST](https://pages.nist.gov/800-63-4/sp800-63b.html), [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Passkey_Security_Cheat_Sheet.html), checked 2026-12-22). NIST recommends at most 24 hours per session at this level; the longer lifetime is accepted because lasting changes ask again.

## Rejected

- **An optional second factor for everyone.** Few would turn it on, and the accounts that can publish are the ones worth stealing.
- **One passkey for sign-in and sign-off.** Every sign-in would ask for the key that can publish, and sign-in would wait for the broker.
- **A mailed sign-in link or code.** The account would be as safe as the mailbox.
- **Passkeys only, no password.** They need HTTPS and a domain name, and some devices can't use them.
- **Sign-in through Google or Microsoft.** It adds an outside dependency and a second recovery path.
- **Locking an account after too many wrong passwords.** Anyone could lock a client out. A steady attack can still hold a password sign-in at the capped wait, which is why the cap is short and a passkey skips it.
- **An owner resetting a member's factors in the app.** One stolen owner session could then take over every member.

## Revisit when

- clients ask for sign-in through their own identity provider;
- self-serve registration is built, and the operator can no longer check who lost every factor;
- ADR-0096's sign-offs ship and two passkeys per approver prove confusing.
