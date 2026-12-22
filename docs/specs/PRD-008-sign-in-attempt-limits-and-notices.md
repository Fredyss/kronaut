# PRD-008: Sign-in attempt limits and password notices

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-22

## Goal

[ADR-0098](../adr/0098-second-factor-sign-in.md) makes sign-in safe in several steps. This PRD is the first one, because it helps every account today and needs no second factor.

Today a guesser is held only by 30 sign-in requests a minute per client address. Nothing counts guesses against one account, and behind a proxy without Cloudflare Access there is no limit at all. Nobody is told when their password changes. After this PRD:

- Wrong passwords for one account slow the next attempt down, up to about a minute. The account is never locked for good.
- A person gets an email when their password changes, if mail is set up.

This protects what the first release in [Goal](../GOAL.md) relies on: a human keeps control of what gets published.

## Scope

**In:**

- A count of wrong passwords per account and client address, and a looser one per account, on `POST /v1/auth/login`.
- An email after a password change in the app and after a reset link sets a new password.

**Out (non-goals):**

- Everything else in ADR-0098. [What comes next](#what-comes-next) gives the order.
- `POST /v1/auth/reauthenticate` and `POST /v1/auth/password/change`: they keep their limit of five failures per session.
- `POST /v1/auth/password`: it takes a signed link, not a guessable password.
- A CAPTCHA, a permanent lock, an unlock command, a list of attempts in the UI.
- An email about wrong passwords or a new sign-in. ADR-0098 mails about wrong second-factor codes only.

## Behaviour

### Attempt limits

1. Each sign-in attempt belongs to two counters:
   - **Pair:** the normalized email with the client address (IPv6 by /64). There is none when the client address is unknown.
   - **Account:** the normalized email alone.
2. Both work the same for an email that no account has, so an answer alone never shows whether an account exists. [One known limit](#permissions-and-security) remains.
3. An attempt is counted as wrong **before** the password is checked, in one short transaction that locks both rows, pair first. So parallel guesses can't outrun the count.
4. If either counter is waiting, the attempt is refused with `429 rate_limited` and `Retry-After`. The password isn't checked and nothing is counted, so a refused attempt never makes the wait longer.
5. An address can't make the account counter wait on its own. Only the first five counted attempts of a pair also raise the account counter, until that counter has reached 50. From then on every counted attempt raises it, so a guesser with many addresses stays slowed down.
6. A successful sign-in sets both counters back to zero.
7. A counter starts again from zero after 24 hours without a counted attempt.

The wait after the n-th wrong password in a row:

| Counter | No wait | Then | Cap |
| --- | --- | --- | --- |
| Pair | n = 1 to 4 | 2, 4, 8, 16, 32 s for n = 5 to 9 | 60 s from n = 10 |
| Account | n = 1 to 49 | 2, 4, 8, 16, 32 s for n = 50 to 54 | 60 s from n = 55 |

When both wait, `Retry-After` is the longer one. All these numbers are tuning values.

The sign-in page needs no change. It already shows "Too many attempts. Wait a moment and try again." for `rate_limited`, in all three languages.

### Every sign-in outcome

| Event | Counters | Answer |
| --- | --- | --- |
| Right password | both back to zero | 200, session cookie |
| Wrong password | pair +1, account +1 by rule 5, wait as above | 401 `unauthenticated` |
| Email that no account has | as for a wrong password | 401, same body as a wrong password |
| Right password on an account with TOTP (refused today) | as for a wrong password | 401, as today |
| Any attempt while a counter waits | unchanged | 429 `rate_limited`, `Retry-After` |
| Client address unknown | account only, every attempt counts | as above |
| Two attempts at once | one after the other through the row lock | each as above |
| The process dies between the count and the answer | stays counted | none; the person tries again |
| Request over 30 a minute from one address | unchanged | 429 from the existing limit, before this one |
| Request that fails the body schema | unchanged | 400 `invalid_request` |

### Password notices

1. These changes send one email to the address on the account:
   - a password change in the app (`user.password_changed`);
   - a reset link that replaces an existing password (`user.password_reset`). The first password of a new account sends none.
2. The email says that the password was changed and that other sessions were signed out. It says what to do if it wasn't them: ask the operator of this Kronaut for a reset link. It holds no link, no address and no token.
3. It is written in the person's language (`users.ui_locale`).
4. The job is queued in the same transaction as the change. So a change that fails sends nothing, and a slow mail server never delays the answer.

### Every notice outcome

| Event | What happens |
| --- | --- |
| Mail server accepts | done |
| Mail server refuses the recipient | warning in the log with the user id only, no retry |
| Mail server unreachable or a temporary error | the queue tries again, up to 10 attempts over about 3.5 hours, then gives up with a warning |
| Mail isn't set up | the job ends without sending; no warning |
| The instance is paused, for example in quarantine after a restore | nothing is sent; the job runs again 15 minutes later with the same `queuedAt` and uses no attempt, until it is 24 hours old |
| The account was erased or has no address | the job ends without sending |
| The job is older than 24 hours, for example from a restored backup | the job ends without sending |
| The worker dies after the mail server accepted | the email may arrive twice; that is accepted |
| Two password changes in a row for one person | one email if the first is still waiting to go out, else two |

## Data

No migration.

- **Counters** use `rate_buckets`, which `kronaut_app` may already read, insert and update, with `kind = 'window_quota'`: `capacity` holds the first count that waits, `tokens` the wrong passwords in a row, `window_start` the last counted attempt, `window_secs` 86,400, and `blocked_until` the end of the wait. The times come from the database clock.
- **Keys:** `endpoint:login:pair:<hex>` and `endpoint:login:account:<hex>`, each with the first 32 hex characters of an HMAC under a new purpose key `login-attempt/v1`. No email or client address is stored. The `endpoint:` prefix satisfies the table's CHECK.
- **Clean-up:** the existing purge deletes rows idle for 30 days.
- **Notices** use the existing graphile-worker queue. The payload is `{userId, notice, queuedAt}`: no address, no text. The jobs have their own `queue_name`, `security-notice`, so at most one runs at a time and a hanging mail server never takes more than one of the worker's four slots from publishing. The job key `security-notice:<userId>` with mode `replace` keeps one waiting notice per person.

## Interfaces

No new route and no change to `openapi.json` schemas.

```ts
// apps/server/src/identity/auth/login-attempts.ts
export interface LoginAttempt {
  readonly email: string;
  readonly clientIp: string | null;
}
export type Counted =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly retryAfterSeconds: number };
export function countAttempt(trx: TenantDb, key: Uint8Array, attempt: LoginAttempt): Promise<Counted>;
export function clearAttempts(trx: TenantDb, key: Uint8Array, attempt: LoginAttempt): Promise<void>;

// apps/server/src/infrastructure/jobs/jobs.ts
JOBS.securityNotice = 'security_notice';
export interface SecurityNoticeJob {
  readonly userId: string;
  readonly notice: 'password_changed';
  readonly queuedAt: string;
}
export function enqueueSecurityNotice(
  trx: TenantDb,
  job: SecurityNoticeJob,
  runAt?: Date | null,
): Promise<void>;

// apps/server/src/identity/auth/security-notice.ts
export interface SecurityNoticeDeps {
  readonly db: Database;
  readonly mailer: Mailer | null;
  readonly logger: Logger;
}
export function securityNoticeTask(deps: SecurityNoticeDeps): Task;
```

- `RequestContext` gains `readonly clientIp: string | null`, filled from the address the pipeline already works out for its own limit. `ipPrefix` stays `null`.
- `HttpKeys` gains `loginAttempt`.
- `tools/lint/feature-imports.json` gains `server/identity/auth -> infrastructure/jobs/jobs.ts`, because `identity/auth` queues the notice in its own transaction, as other features queue their jobs.
- The worker reads the recipient's address and language as that user (`withActor({ kind: 'user', id })`), since `users` shows a row only to its own user. It writes nothing but a deferred job.

## Permissions and security

- **A refused attempt tells nothing:** neither whether the account exists nor whether the password was right.
- **The dummy hash stays,** so an unknown email still takes as long as a known one.
- **Known limit, holding up an account:** it takes at least 10 addresses to make the account counter wait. After that one guess a minute, even from a single address, keeps it waiting, so the person may get 429 with the right password for as long as it goes on. Behind a proxy without Cloudflare Access, where no client address is known, one client is enough. Open sessions go on. ADR-0098 accepts this and lifts it for passkeys, and Cloudflare Access in front stops it.
- **Known limit, an account in use:** a guesser who keeps the account counter waiting can notice that it went back to zero, which only a real sign-in does. The other choice, not clearing it, would leave the person waiting after their own sign-in, so this is accepted.
- **Never logged:** the email, the address or the counter key.

## Slices

`apps/server/src/identity/auth/**` is closed to factory agents (`protected_paths`) and needs the maintainer's review (ADR-0071). So there are no TASK files: an interactive session builds each slice as its own PR into `main`.

**Slice 1: attempt limits.** Done when:

1. After five wrong passwords for one email from one address, the next attempt answers 429 with `Retry-After` of at most 2, also with the right password.
2. Once the wait is over, the right password signs in, and four wrong ones after that don't wait again.
3. A client at another address isn't held up by any number of wrong passwords from one address, but five from each of 10 addresses hold up everyone.
4. An unknown email gets the same status, body and wait at every step.
5. Of 20 parallel wrong attempts, at most five reach the password check.

**Slice 2: password notices.** Done when:

1. A password change in the app and a reset that replaces a password each send one email, in the person's language.
2. The first password of a new account, and a change that is refused, send none.
3. A temporary mail error is tried again; a refused recipient isn't.
4. Without mail set up, both changes still work.
5. On a paused instance nothing is sent. After the release, a notice younger than 24 hours goes out.

The slices don't depend on each other.

## Rollout

No flag and no new setting. Each slice updates in its own PR: the [Security](../architecture/06-security.md) chapter, [Operations](../architecture/11-operations.md) and [Security tests](../reference/security-tests.md) (slice 1 adds `RL-03 login_attempt_limits`).

## Testing

- **Database tests** for each row of both outcome tables that the server can produce, through the routes and the worker task.
- **Unit test** for the wait table: n = 4, 5, 9, 10 and 49, 50, 54, 55.
- **SEC-01:** the canary password and email appear in no log line, job row or counter key.
- `RL-02` and the existing sign-in tests stay green.

## Technology

None.

## What comes next

Each step is its own PRD, written when the one before it is on `main`. The last four points of ADR-0098's review are placed here, so they aren't lost.

| Step | Holds | Must also cover |
| --- | --- | --- |
| 2. TOTP and recovery codes | schema and grants, how a session was opened, enrolment from a one-time link, sign-in with a code, wrong-code counts and mails, CLI clear, every restore ends every session | After a first enrolment, a factor change, a password change and a CLI clear, the person sees the API keys and agents they sponsor, to keep or revoke. Ending sessions alone leaves a thief's key working |
| 3. Passkeys | enrolment and sign-in, RP ID, move to another host | |
| 4. Recent authentication | the 10-minute default rule, the exemption file, its route test | It applies to every post added to an evergreen pool (`evergreen.mark`), not only the first. Editing a post already in the pool is named as not covered, like the series case |
| 5. Mailed reset and address change | both, with confirm pages | |
| 6. Release 2 | enforcement | No upgrade from before release 1 straight to release 2, as in ADR-0096. Steps 2 to 5 are release 1, and their rules start there |

## Decisions

| Decision | Reason |
| --- | --- |
| Count before the check, clear on success | Checking first lets parallel guesses through before any is counted |
| `rate_buckets`, not columns on `users` | It also holds unknown emails and needs no migration. The columns ADR-0098 plans on `users` are for second-factor counts and come with step 2 |
| Five and 50 | Five matches the limit of an open session. 50 leaves room for a person behind a proxy, where only the account counter works |
| An own purpose key | The email's HMAC shouldn't share a key with the address buckets |
| A queued job, not a send inside the request | The answer doesn't wait for the mail server, and a restart doesn't lose the email |
| An address adds five at most to the account counter | Otherwise one script could make every other address wait after about 40 minutes |
| A paused instance defers a notice | Dropping it would lose a real warning when an operator pauses publishing; sending it could mail people from a restored copy |
| Always queue, and let the worker see that mail is off | The routes need no mail setting |
| No TASK files | See Slices. Opening `identity/auth` to factory agents would weaken a protection for little gain |

## Open questions

None.
