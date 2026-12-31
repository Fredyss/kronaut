# ADR-0127: People let in by Cloudflare Access can make their own account

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0098](0098-second-factor-sign-in.md): an account's first password may come from a person whom Access let in, not only from a one-time link. And [ADR-0126](0126-a-new-account-gets-its-password-link-by-mail.md): the operator no longer has to make the account first, and the mailed link stays for accounts they do make.
- **Enforced by:** `apps/server/src/identity/auth/sign-up/sign-up.db.test.ts` (AUTH-09), and the tests of the Access check and the settings

## Decision

With `ACCESS_SIGN_UP=true`, a person whom Cloudflare Access let in, and whose address has no account, is asked for a workspace name and a password. They then have an account and an empty workspace of their own, and are signed in. The operator only adds the address to the Access policy.

- **The address comes from Access's signed assertion,** which the server verifies on every request. Nothing typed or sent can change it: the page sends back the address it showed, and when Access has vouched for another one since, nothing is made. So a person can only ever act for their own address, and learns nothing about anyone else's.
- **Only an account without a password can be started this way.** An account that the operator made and nobody has used yet gets its first password. One that has a password is never touched: Access still doesn't sign anyone in and isn't a factor, as ADR-0098 says.
- **Off unless it is switched on.** Without Access, the server refuses to start with the setting. A service token names no person, so it can't sign up.
- **Never for an instance admin's address** (`KRONAUT_INSTANCE_ADMINS`). That account opens the server's own pages from the start, so it is made on the command line.

## Why

A new person used to land on a form that asks for a password they don't have, and the operator had to run a command and pass a link on. The operator already decides in Access who gets in, and Access has just proven the address, with a code sent to it or through the identity provider that the operator chose.

## Rejected

- **Mail a link first.** With Access's one-time PIN it proves the same mailbox twice, minutes apart, and adds a step that people get lost in.
- **Open sign-up with an email check.** Anyone could take storage and send mail from the instance. A hosted version needs limits and entitlements first ([ADR-0019](0019-entitlements-boundary.md)).
- **Let the person type the address.** Any allowed person could then test which addresses have an account.
- **On whenever Access is set up.** An update would quietly let everyone on an existing Access list make workspaces.

## Consequences

- Everyone on the Access list can make one account with a workspace, reviewers who were added only to open a review link included. They reach no one else's workspace.
- The account is as safe as the way people pass Access. With an identity provider that lets a person name an address it never checked, someone could take an unused address. The self-hosting guide says which login methods fit.
- Whoever uses a browser that has passed Access for an address without an account can make that account.
- Taking an address off the Access list keeps the person out, but their account and scheduled posts stay.
- There is no storage limit for each workspace yet, so the list should hold only people the operator trusts with it.

## Revisit when

Kronaut runs without Access in front of it, or a hosted version opens sign-up to anyone.
