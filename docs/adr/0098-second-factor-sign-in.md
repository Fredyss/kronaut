# ADR-0098: People sign in with a passkey, or a password plus a second factor

- **Status:** Proposed
- **Date:** 2026-12-22
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0028](0028-roles-and-the-approval-flag.md): re-authentication uses the second factor, and changes that give lasting access need it too. The 12 hours for approving a post stay.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md): two global tables and two entry points join the lists, and two existing entry points return more.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md) and [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): granting a standing approval and making a deciding review link need the shorter window below, not 12 hours.
  - [ADR-0095](0095-credential-broker.md) and [ADR-0096](0096-signed-publishing.md): "every passkey" enrolled on the broker means every sign-off passkey. A sign-in passkey is a different key and is enrolled in the app.
- **Enforced by:** nothing yet. Planned:
  - database tests that a password alone opens no full session for a member who needs a second factor, and that a password reset removes no factor;
  - a route test that lists every route needing recent authentication;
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

- **A password alone never enrols it.** A new account enrols from its one-time setup link. An existing account needs its password and a one-time link, mailed to its address, or printed by the CLI where mail isn't set up.
- **Further factors** need recent authentication with one the person already has, or the recovery path below.
- **Recovery codes** are made with the first factor, shown once and stored only as HMACs.

**The sign-in passkey**

- **Its RP ID is the exact host of `KRONAUT_PUBLIC_URL`,** not the registrable domain ADR-0096 uses. The browser therefore never offers one key for the other's purpose.
- **It never signs off a post,** and the broker never accepts it.
- **Moving to another host ends it.** The person then signs in with a password and a TOTP or recovery code, and enrols a new one.

**Recent authentication**

- **Needed within the last 10 minutes** (a tuning value) for a change that keeps acting, or keeps letting someone in, after the session ends:
  - connecting a channel, creating an API key, consenting to an agent, webhooks, provider apps and members;
  - approval policy, standing approvals and deciding review links;
  - feeds, evergreen pools and series;
  - the person's own password, address and factors.
- **With what:** a passkey, or the password plus a TOTP code. Only a person without a second factor uses the password alone.
- **A recovery code** with the password counts for one thing only: enrolling or replacing the person's own factor.
- **Changing the address** needs a second factor to be set up already. Otherwise a password alone could move the enrolment link to another mailbox.
- **Never needed to take access away:** revoking a key or agent, disconnecting a channel or signing out. Removing one's own factor does need it.

**Getting back in**

- **A mailed password reset** is only for an account that has a second factor. Any other account gets its reset link from the CLI, because the mailbox would otherwise supply both the password and the enrolment link.
- **A reset** sets a password and ends every session. It never removes a factor and never signs the person in. At the next sign-in the person is shown the API keys and agents they sponsor, to keep or revoke.
- **Someone who lost every factor** goes to the operator. Only the break-glass CLI removes factors. It ends every session and prints a new one-time link. No owner or admin can do it for another member in the app.
- **The last factor** of a person who must have one can be replaced, not removed.
- **Every change** of password, address or factor is mailed to the person where mail is set up. An address change is mailed to the old address too.

**Guessing**

- **Failures count per account as well as per address,** for passwords, TOTP codes and recovery codes, and for addresses no account has. The wait grows up to a cap and never becomes a permanent lock. A passkey sign-in isn't held up by it.
- **A TOTP code works once.**

**Database** (ADR-0056's lists)

| Object | `kronaut_app` |
|---|---|
| `user_passkeys` | own rows only: `SELECT`, `INSERT`, `UPDATE` (name, sign counter, backup state, last use), `DELETE` |
| `user_recovery_codes` | own rows only: `SELECT`, `INSERT`, `UPDATE` (used at), `DELETE` |
| `auth_lookup_passkey` | `EXECUTE`: from a credential id to the user id and public key, before the actor is known |
| `auth_login_lookup`, `auth_lookup_session` | as today; the first also returns whether the account has any second factor, the second how the session was opened |

`kronaut_operator` gets `EXECUTE` on one new function, `second_factor_missing`. It returns the id and address of each member who must have a second factor and has none. The CLI adds instance admins from its config.

The TOTP seed stays sealed (ADR-0021). The app checks codes until ADR-0095's broker exists; then the broker does.

**Rollout:** release 1 ships enrolment and asks for it, and the CLI lists who still lacks a second factor. Release 2 enforces it.

**What it doesn't cover**

- **A compromised app process or a stolen live session.** ADR-0096 bounds what the first may publish. Recent authentication keeps the second from gaining lasting access, but it can still do what needs none, such as scheduling a post under policy `none`. A session stolen within those 10 minutes can gain lasting access too.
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
- **Locking an account after too many failures.** Anyone could lock a client out.
- **An owner resetting a member's factors in the app.** One stolen owner session could then take over every member.

## Revisit when

- clients ask for sign-in through their own identity provider;
- self-serve registration is built, and the operator can no longer check who lost every factor;
- ADR-0096's sign-offs ship and two passkeys per approver prove confusing.
