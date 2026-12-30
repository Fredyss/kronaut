# ADR-0126: A new account gets its password link by mail

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0098](0098-second-factor-sign-in.md): an account that never had a password may get its link by mail, not only from the command line.
- **Enforced by:** `apps/server/src/actors/cli/first-password.db.test.ts` (AUTH-08)

## Decision

When the operator makes an account on the command line, Kronaut also mails that person a link to choose their first password.

- **Only for an account that has no password yet.** Once it has one, ADR-0098 holds as before: without a second factor, a reset link comes only from the command line.
- **The link works for 72 hours** (a tuning value), as an invite's does ([ADR-0106](0106-team-members-join-by-invite.md)), **and once.** It is dead as soon as a password is set, whichever link was used, and after a restore. A link that the command line prints still ends after 15 minutes.
- **Never to an instance admin** (`KRONAUT_INSTANCE_ADMINS`). Their account opens the server's own pages from the start, so their link comes only from the command line. The command checks the list in its own settings and queues no mail for such an address. The worker checks the list it started with once more before it sends. A link that went out before the address was added keeps working until it ends.
- **It goes only to the account's own address.** It is made when the mail is sent, and is never stored or logged.
- **The command line still prints a link,** so an instance without mail works as before. Asking it for a new link while there is no password mails a new one too. An older link isn't called back: it works until its time is up or a password is set.

## Why

The operator had to pass each link on by hand, within 15 minutes, over whatever chat they had. ADR-0098 keeps reset links out of the mail because the mailbox would then supply both the password and the link to set up a second factor. A new account has neither, and unless it is an instance admin's it holds nothing but an empty workspace, so its mailbox can only give that away.

## Rejected

- **15 minutes for the mailed link too.** Most people read the mail later, and the operator would be asked for a new link each time.
- **Stop printing the link.** The command line doesn't know whether mail works, and an instance without mail would lock out its first owner.
- **A page where anyone can ask for a link.** It needs limits against abuse and must not tell who has an account. It can come later.

## Consequences

- Whoever reads the mailbox first within 72 hours can take the new account. The person then finds that their link no longer works and asks the operator.
- A mistyped address gives a stranger an empty account, unless something in front of the instance, such as Cloudflare Access, keeps them out. To end a mailed link early, the operator prints one with `reset-password` and sets a password with it. Do that too before adding an address to the instance admins while its account has no password.

## Revisit when

People can sign up by themselves, or accounts are made with something already in them.
