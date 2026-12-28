# PRD-009: Authenticator app and recovery codes

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

This is step 2 of [ADR-0098](../adr/0098-second-factor-sign-in.md). Step 1, attempt limits and password notices, is on `main` (#360, #375).

Today a stolen password opens a full session. After this PRD a person can add an authenticator app, and from then on their password alone opens nothing. Ten recovery codes let them in without the phone. An operator can clear a person's second factor when everything is lost.

Setting one up stays voluntary until step 6 enforces it. The app asks everyone who will need it.

This protects what the first release in [Goal](../GOAL.md) relies on: a human keeps control of what gets published.

## Scope

**In:**

- Signing in, re-login and the password change with a code from an authenticator app (TOTP).
- Recovery codes for signing in.
- Setting up, replacing and removing the authenticator app, and making new recovery codes.
- The one-time link that an existing account needs before its first factor, mailed or from the CLI.
- Counting wrong codes, and the mails about them and about every factor change.
- A record of how each session was opened.
- `kronaut user` commands: print a setup link, clear a second factor, list who still lacks one.
- Every restore ends every member session.
- After a change that suggests a thief was in, the person sees the API keys and agents they sponsor, to keep or revoke.

**Out (non-goals):**

- Everything in steps 3 to 6 of [What comes next](#what-comes-next). In particular nothing here refuses a person who has no second factor, and the 10-minute rule for other changes is step 4.
- Codes by SMS or email. ADR-0098 rules email out.
- "Remember this device".
- Reviewers, API keys and OAuth grants: they sign in as before.

## Terms

The [Glossary](../../GLOSSARY.md) gains these in slice 1:

- **Second factor:** what a person proves besides their password: a code from an authenticator app, or a recovery code.
- **Recovery code:** one of ten codes, each good for one sign-in without the authenticator app.
- **Setup link:** a one-time link that lets an account without a second factor add its first one.

## Behaviour

### Signing in

1. The person enters email and password, as today. The limits of step 1 apply unchanged.
2. A wrong password answers as today, so nothing shows whether the account has a second factor.
3. A right password on an account without a second factor signs in, as today.
4. A right password on an account with one answers `code_required` with a **challenge**: a signed text, good for 5 minutes, that only says "this person's password was right". No session exists yet. The password counters go back to zero, since the password was right.
5. The page asks for the 6-digit code, with a way to use a recovery code instead. The page keeps the challenge in memory only.
6. A right code opens a full session. A recovery code works once.
7. A challenge stops working when the password changes, or when the authenticator app is set up, replaced, removed or cleared.

### How a session was opened

Each session stores `password`, `totp` or `recovery_code`. Sessions from before the upgrade count as `password`. In this step the value is only recorded; steps 4 and 6 use it.

A session opened with a recovery code is a full session, but counts as **not** recently authenticated: approving a post asks the person to confirm with password and authenticator code first. Its `reauthenticated_at` is set to 1970-01-01, because the column can't be empty. For 15 minutes it may also replace the authenticator app, because its owner has most likely lost the phone.

### Confirming in an open session

- `POST /v1/auth/reauthenticate` and `POST /v1/auth/password/change` take the password and, on an account with a second factor, an authenticator code. Today both refuse such an account.
- `/totp/start` for a replacement, `/totp/remove` and `/recovery-codes` check password and code the same way, under the same locks. A wrong one answers 422 at `body.password` with the code `incorrect`, and the fifth failure 401 as today.
- A recovery code isn't accepted in any of them.
- A wrong password and a wrong code get the same answer, so a stolen session can't be used to test a password. Both count towards the existing five failures that end the session.

### Setting up the first factor

An account never gets its first factor with a password alone. The right to set one up belongs to one browser session, for 15 minutes, and comes from one of these:

| Who | How the session gets the right |
| --- | --- |
| A new account | It opens its setup link and chooses a password. That opens a session with the right, and the page goes on to the setup. The person can skip it |
| An existing account | It opens a setup link and enters its password there. That opens a new session with the right |

An existing account gets the link in two ways:

- **By mail:** a button in Settings → Account mails it to the account's own address, at most once a minute. Without mail set up, the page says to ask the operator.
- **From the CLI:** `kronaut user second-factor-link <email>` prints it.

The first writes `user.setup_link_mailed`, the second `cli.setup_link_issued`, so the log shows where a link came from.

The session that asked for the link gets no right. The link lives 15 minutes, works once, and stops working for good when the password changes or a factor is set up, replaced, removed or cleared. So a second link that nobody opened is dead too, even after a clear. An account that already has a factor can't get one.

The setup itself:

1. The page shows a QR code and the same secret as text.
2. The person enters the code that their app shows. Only then is anything stored.
3. The page shows ten recovery codes once, with buttons to copy and download, and a checkbox "I saved them" before it goes on.
4. Every other session of the person ends. This one continues with a new cookie, counts as opened with `totp` and as just authenticated. Its right to set up ends in the same transaction, so a further change needs password and code.
5. The person gets an email, if mail is set up.

If the answer of step 2 gets lost on the way, the factor is set up but the codes were never seen. The person then makes new ones.

### Changing it later

| Change | Needs | Effect |
| --- | --- | --- |
| Replace the authenticator app | password and a current code; or a session opened with a recovery code within the last 15 minutes | new secret, ten new recovery codes, both kinds start with a clean count, other sessions end and this one loses its right, email |
| New recovery codes | password and a current code | the old set stops working, recovery codes start with a clean count, email |
| Remove the authenticator app | password and a current code | recovery codes and both counts are deleted too, other sessions end and this one loses its right, email. Refused for a person who must have a second factor |

A **clean count** is zero wrong codes, not switched off, and no wait. The first setup starts both kinds with one too.

A replacement made with password and code leaves the session as opened with `totp` and just authenticated. One made on the 15-minute right of a session opened with a recovery code changes neither value: it stays `recovery_code` and can't approve until the person confirms with password and a code from the new app (ADR-0098).

**Who must have one:** owners, admins, editors, everyone who may approve, and instance admins, read live over all of a person's workspaces (ADR-0098).

### Being asked to set it up

A person who must have a second factor and has none sees a bar above the app: "Add a second step to your sign-in", with a link to Settings → Account. They can hide it for 7 days in that browser.

### Checking keys and agents

After one of the events below, the next page the person opens shows the API keys and connected agents they sponsor in every workspace, each with "Revoke". An agent whose app Kronaut couldn't check says "Not verified", because anyone can give an app a known name, and the page names the host its sign-in went to. A workspace closed for deletion counts too (ADR-0113). Its keys can be revoked only once it is open again, and undoing the deletion doesn't ask again about a key the person already confirmed. One that waits for its confirmation after a restore (ADR-0111) is listed too. They confirm with "The rest is mine". That covers only what the page showed: if an active key or agent is missing from it, nothing is confirmed and the page shows the new list. Until then it comes back.

- a password change or reset;
- the first factor, or a replaced or removed one;
- a clear by the operator.

It asks only while a key or agent made before the event, or in the two minutes after it, is still active. The two minutes are for access a thief had already begun: an agent's code can be redeemed for 60 seconds, and a key being made at that moment can carry a later time. One that appears in them after the person confirmed is asked about again. An account's first password isn't an event here, so neither it nor a first key made later asks anything. The page then lists all of them, also newer ones. A person who sponsors nothing never sees it. Password changes from before the upgrade count too, on purpose: nobody was asked to check then, and one confirmation settles it.

Someone who may not revoke (ADR-0070) is told to ask an owner or admin.

### When everything is lost

`kronaut user clear-second-factor <email>` deletes the person's authenticator app and recovery codes, ends every session, mails the person, and prints a new setup link. The person signs in through that link with their password. If they lost the password too, the operator first runs `kronaut user reset-password`, waits until the person has set a new one, and clears then: a new password voids a setup link printed earlier. No owner or admin can clear it for someone in the app.

The same goes when someone was guessing codes, because they know the password and a clear would leave the account on it alone. So the command refuses, with nothing changed, while a kind has five or more wrong codes in a row or is switched off, unless the password was changed after the last wrong code. It tells the operator to run `reset-password` first.

The command works in this order, because no single database role may do all of it:

1. As the app: find the person by address. An unknown address ends the command.
2. As the operator: `second_factor_clear`, in its own transaction. It checks for guessing under the lock on the user's row, and then returns false with nothing changed. A new password must differ from the current one (422 `unchanged`), so retyping it doesn't count as new.
3. As the app: queue the mail `second_factor_cleared`, then make the link.

If the mail can't be queued, the clear stands: the command still prints the link, and says on stderr that no mail went out and the operator should tell the person. If making the link fails, the operator runs `second-factor-link`. Running the clear again is safe.

`kronaut user second-factor-missing` lists the address of everyone who must have a second factor and has none. It joins two sources and names each address once:

- members, from `second_factor_missing`;
- each address in `KRONAUT_INSTANCE_ADMINS`, looked up as the app with `auth_login_lookup`, and listed when `totp_enabled` is false. An address without an account goes to stderr as "no account", not into the list.

## Wrong codes

Wrong codes are counted per account, separately for the authenticator app and for recovery codes. They count only after a right password, so an outsider can't raise them.

| n-th wrong code in a row, of one kind | Effect on that kind |
| --- | --- |
| 1 to 4 | none |
| 5 to 9 | the next one waits 2, 4, 8, 16, 32 s |
| 5 | also an email: someone knows the password |
| 10 to 99 | the next one waits 60 s |
| 100 | that kind is switched off, email |

A switched-off kind still counts as set up: the account never becomes one with a password alone. A sign-in with the other kind switches it back on, and so do the CLI clear and a new factor of that kind ([Changing it later](#changing-it-later)). With both switched off, or with the app switched off and no recovery code left, only the CLI helps, and the page says so.

### Every outcome of a code at sign-in

| Event | Counter of that kind | Answer |
| --- | --- | --- |
| Right authenticator code | both kinds back to zero and on | 200 `signed_in`, session `totp` |
| Right, unused recovery code | both kinds back to zero and on | 200 `signed_in`, session `recovery_code` |
| Wrong code, or a used recovery code | +1, effects as above | 422, `body.code` `incorrect` |
| An authenticator code that was already used | +1 | same |
| Any code while that kind waits | unchanged | 429 `rate_limited`, `Retry-After` |
| Any code of a kind that is switched off | unchanged | 422, `body.code` `switched_off` |
| Challenge expired, forged, or older than a password or factor change | unchanged | 401; the page goes back to the password |
| Right password while a setup or password change commits | the session isn't created | a new factor: 200 `code_required`; a new password: 401, as for a wrong one |
| The same right code twice at once | one after the other through the row lock | one 200, one 422 |
| The process dies before the commit | unchanged | none; the person tries again |
| Request over 30 a minute from one address | unchanged | 429 from the existing limit |

### Every outcome of a code in an open session

| Event | Effect | Answer |
| --- | --- | --- |
| Right password and code | authenticator counter back to zero | as today |
| Wrong password | failure of the session +1 | as today |
| Right password, wrong or already used code | failure of the session +1, authenticator counter +1 | as for a wrong password |
| Right password, no code | failure of the session +1 | as for a wrong password |
| Authenticator app switched off | failure of the session +1 | as for a wrong password |
| Fifth failure | the session ends | 401, as today |
| The account counter waits | no wait here (ADR-0098) | as above |
| A code sent for an account without a second factor | ignored | as today |

### Every outcome of the code that confirms a setup

It checks a secret the person has just been shown, so there is nothing to guess and a wrong code counts nowhere.

| Event | Effect | Answer |
| --- | --- | --- |
| Right code | factor stored, `totp_last_step` set to this code's step, clean counts, new recovery codes, the session's right ends | 200 with the recovery codes |
| Wrong code | nothing stored; the same setup can be tried again until it expires | 422, `body.code` `incorrect` |
| Setup expired, forged, from another session, or older than a password or factor change | nothing stored; the page starts again | 422, `body.code` `setup_expired` |
| The same setup confirmed twice at once | one after the other through the row lock | one 200, one 401, because the first gave the session a new cookie |

The code isn't compared with the old app's `totp_last_step`: that step belongs to the old secret, and both apps show codes for the same 30 seconds.

## Data

Slices 1, 2 and 4 add migrations, with the next free numbers.

**Slice 1:**

- `sessions.opened_with text NOT NULL DEFAULT 'password'`, CHECK in `password`, `totp`, `recovery_code`, `passkey`; `sessions.enrol_until timestamptz`, which holds the right to set up or, in a session opened with a recovery code, to replace. The app may `UPDATE` both.
- `users.totp_failures`, `users.recovery_failures` (`integer NOT NULL DEFAULT 0`), `users.totp_off_at`, `users.recovery_off_at` (`timestamptz`). The app may `UPDATE` them. The TOTP seed columns and `totp_last_step` exist since `v1.sql`.
- `user_recovery_codes (id, user_id → users ON DELETE CASCADE, code_hash hash32, created_at, used_at)`, unique on `(user_id, code_hash)`, RLS `self_only`. The app gets `SELECT`, `INSERT`, `DELETE` and `UPDATE (used_at)`.
- Each counted wrong code writes a `security_events` row `auth.code_failed` with the kind in its detail, so a clear can tell when the last one was (slice 2).
- `auth_lookup_session` also returns `opened_with`. Its return type changes, so it is dropped and created again in one transaction, with its grants.

**Slice 2:**

- `second_factor_missing(p_rp_id text)`: id and address of each member who must have a second factor and has none. Operator only. `p_rp_id` is unused until step 3, when passkeys count.
- `second_factor_clear(p_user uuid)`: locks the user's row, deletes recovery codes, TOTP seed, counters, switched-off marks and sessions of one person, and writes `cli.second_factor_cleared`. It returns false instead while someone may be guessing codes: the newest `auth.code_failed` is compared with the newest password event by id. Operator only.
- A partial index on `security_events (user_id, id DESC)` for the four factor events, in a migration of its own.
- `instance_mark_restored()` also deletes every row of `sessions`. A restore to before slice 2 brings the older function back. `restore-complete` then still pauses publishing, sees that the schema can't end them all (`restore_pause_access()`, the newest part of a restore, doesn't exist), ends with an error and tells the operator to run `migrate` and then `restore-complete` again. It doesn't refuse up front, because the pause must come before the app starts.

**Slice 4:**

- `auth_sponsored_grants(p_user uuid)`: the active keys and agents a person sponsors in every workspace, with `can_revoke`, the checked host of an agent's app and the host its sign-in went to. Only the acting user gets an answer. Row-level security shows the app one workspace at a time, so the list needs a function.
- A partial index on `security_events (user_id, id DESC)` for the events that call for a check and for `user.access_reviewed`, in a migration of its own.

**Locks:** every path takes the user's row before any session row, `second_factor_clear` included. Confirming and the password change lock their session first today, so slice 1 turns them round. Creating a key or an agent and confirming the check of slice 4 also take one advisory lock per sponsor, the confirmation after the user's row.

**Making a session:** each route that makes one (`/login`, `/login/code`, `/setup-link/open`, `/password`) locks the user's row in the transaction that inserts it, and checks there that the password hash and the newest factor event are still the ones it judged by. So no session made with a password alone survives a setup that ran beside it.

`auth_login_lookup` stays as it is: the app reads the rest as the user once the password was right. ADR-0098's change to it comes with step 3. The exact lists of TEN-04 to TEN-07 in `packages/db/test/privileges.sql` change with each migration.

**What is stored how:**

- **The TOTP seed** is sealed like every credential (ADR-0021), with the user id in both id places of the AAD and `totp` as the provider. `packages/credentials` doesn't change.
- **A recovery code** is 80 random bits, shown as four groups of four characters without the letters I, L, O and U. Only an HMAC over the user id and the code is stored, under the new purpose key `recovery-code/v1`.
- **Tokens without a table:** the challenge, the setup link and the unconfirmed secret are HMAC-signed like the reset link, each under its own purpose key (`sign-in-challenge/v1`, `setup-link/v1`, `totp-setup/v1`). Each is bound to the user, an expiry, the password hash and the id of the person's newest **factor event** in `security_events`, or its absence, and the last restore (`restore_epoch` and `restore_id` in `instance_state`). Factor events are `user.second_factor_added`, `user.second_factor_replaced`, `user.second_factor_removed` and `cli.second_factor_cleared`. Every one moves the binding forward, while the TOTP nonce would return to "absent" after a removal or a clear and wake old links. The newest is the highest id: `uuidv7()` reads the clock when the row is written, and each writer holds the lock on the user's row by then. A clear writes its event even when there was nothing to clear. The unconfirmed secret lives 10 minutes and is also bound to the session and to what allowed it. One started on the session's right ends with that right.
- **"Works once" for a setup link:** opening it writes `user.setup_link_opened` with the first 128 bits of the link's SHA-256, under a lock on the user's row. A second opening finds that row.
- **The wait after a wrong code** uses `rate_buckets` like step 1: `endpoint:login:code:<kind>:<hex>`. The count itself lives on `users`, because it must outlast the purge of idle buckets.
- **Whether keys and agents still need a check** is derived from `security_events`: E is the newest event that calls for one, R the newest `user.access_reviewed`. It is due while an active key or grant they sponsor was created at most two minutes after E, and R is older than E or older than that key or grant. The times of E and R are read from their ids, which the database writes, so all of it compares on one clock. R and a key are compared by the time in their ids, because `created_at` is when the transaction that made the key began; one from the same millisecond counts as newer. Without E nothing is due. Keys and grants are read only when R is missing or less than two minutes newer than E. A first password writes `user.password_reset` with `first: true` in its detail and isn't an E. No new column.

## Interfaces

All under `/v1/auth`, except the last two.

| Route | Auth | Body → answer |
| --- | --- | --- |
| `POST /login` | public | as today → `{status: 'signed_in', userId}` or `{status: 'code_required', challenge, methods}`; `methods` holds `totp`, `recovery_code`, or nothing when only the CLI helps |
| `POST /login/code` | public | `{challenge, method, code}` → `{status: 'signed_in', userId}` |
| `POST /reauthenticate`, `POST /password/change` | session | plus optional `code` |
| `POST /password` | public | as today → 200 `{setup: boolean}` instead of 204. `true` for a new account, whose session cookie comes with it |
| `POST /setup-link` | session | → `{mailed: boolean}`; 409 with a factor; 429 within a minute |
| `POST /setup-link/open` | public | `{token, password}` → 204 and a session cookie; 400 for a link that no longer works; 422 at `body.password` with `incorrect` for a wrong password |
| `POST /totp/start` | session | `{password, code}` to replace; nothing with a setup right → `{secret, uri, setup}` |
| `POST /totp/confirm` | session | `{setup, code}` → `{recoveryCodes}` |
| `POST /totp/remove` | session | `{password, code}` → 204; 422 `second_factor_needed` |
| `POST /recovery-codes` | session | `{password, code}` → `{recoveryCodes}` |
| `GET /v1/me` | session | plus `secondFactor: {totp: 'on' \| 'off' \| 'none', recoveryCodesLeft, needed, setupUntil}` and `accessReviewDue` |
| `GET`, `POST /v1/me/access-review` | session | list of sponsored keys and agents with `canRevoke`; `POST {shown: [id]}` marks it done, or answers 409 `conflict` when an active one isn't in `shown`. Revoking uses the existing routes |

- `POST /login/code` and `POST /setup-link/open` join `public-routes.json`. Both are added to the `auth` family of the address limit.
- `POST /setup-link/open` checks a password, so it uses the counters of step 1.
- No answer that holds a secret or recovery codes is stored for a replay: these routes are not idempotent. Every API answer already sends `Cache-Control: no-store`.
- `POST /totp/start` without the right and without a valid password and code answers 403 `forbidden` with the detail `setup_link_needed` on an account without a factor, and as in an open session above on one with a factor.
- `SessionInfo` gains `openedWith`. `AuthDeps` gains the keyring, the mailer and the new keys.
- `SecurityNoticeJob.notice` gains `second_factor_added`, `second_factor_replaced`, `second_factor_removed`, `second_factor_cleared`, `recovery_codes_renewed`, `wrong_codes` and `codes_switched_off`. The job key becomes `security-notice:<userId>:<notice>`, so one kind never replaces another. The setup link is sent while the request waits, like a review link's code, because a queued job must hold no token.

**TOTP:** RFC 6238 with SHA-1, 6 digits, 30 seconds and a 160-bit secret, since common apps ignore other settings. The current step and one on either side are accepted, and only a step later than `totp_last_step`, except when [confirming a setup](#every-outcome-of-the-code-that-confirms-a-setup). It is about 20 lines over `node:crypto`, checked against the RFC's test vectors. The issuer shown in the app is `Kronaut (<host>)`, so two instances can be told apart.

## Permissions and security

- **All changes are the person's own** (`SELF_ACTION`). No role can see or change another member's second factor.
- **Never logged or stored in a job:** a code, a secret, a recovery code, a challenge or a link. SEC-01 covers each with a canary.
- **The challenge shows that a password was right.** Any sign-in in two steps does. That is why five wrong codes send an email.
- **The API process holds the seed's key,** as it does for channel credentials, until ADR-0095's broker exists.
- **A code can be phished** in real time. Step 3 adds the factor that resists it.
- **A stolen session opened with a recovery code** can replace the factor within its first 15 minutes. The other way would cost the person a second recovery code at the worst moment, and the email tells them.
- **A restore** brings back factors and used codes as the backup held them. The CLI tells the operator to have people check theirs.

## Slices

`apps/server/src/identity/auth/**` is closed to factory agents. So there are no TASK files: an interactive session builds each slice as its own PR into `main`, in this order. Until slice 3 nobody can set a factor up, so slices 1 and 2 change nothing a person sees.

**Slice 1: signing in with a code.** Migration, TOTP, recovery codes, sign-in, confirming in an open session, wrong codes and their mails, the code step on the sign-in page and in the password dialogs. Done when:

1. With a factor set up, the right password alone opens no session, and password plus a right code does. The session records how it was opened.
2. Every row of both tables under [Wrong codes](#wrong-codes) behaves as written.
3. A session opened with a recovery code can't approve until it is confirmed with an authenticator code.
4. Accounts without a factor sign in, confirm and change their password as before.
5. A sign-in that overlaps a setup or a password change opens no session on the old state, and confirming a code while the operator's row lock is held waits instead of failing.
6. The mail catalogue holds every text only the server shows, the four `meta_status_*` texts included, and `docs/specs/README.md` says so (carried over from #377). New email texts go there too.

**Slice 2: getting back in.** `clear-second-factor`, `second-factor-missing`, and every restore ends every member session. Done when:

1. Clearing removes the factor and every session of that person only, and writes the event.
2. The list holds exactly the people who must have a factor and have none, instance admins included.
3. The clear refuses after five wrong codes until the password is new, and then works.
4. The clear queues its mail, and still prints its result and a warning when that fails.
5. An instance admin with a factor isn't listed, one without is, whatever their role, and one without an account is named on stderr.
6. After an import, also of a backup made before this change, and after `restore-complete`, no session works. For the import, the restore script itself deletes the rows of `sessions` in its transaction, because an older backup brings the older function.
7. On a schema from before this slice, `restore-complete` pauses publishing and ends with the error. After `migrate` and a second run no session works.
8. The app role can call neither new function.

**Slice 3: setting it up.** Setup links by mail and CLI, setup, replace, remove, new codes, the account page, the bar, the mails, and the link that `clear-second-factor` prints. Done when:

1. A password alone never leads to a first factor: a session without the right gets 403, also the one that asked for the link.
2. A setup link works once, for 15 minutes, only with the password, and not after a password change or a setup.
3. A new account can go from its first link to a finished setup without signing in again.
4. Setting up, replacing and removing end the person's other sessions and send one email each.
5. A person who must have a factor can replace it, not remove it.
6. After a finished setup, replacement or removal, the same session can't start another without password and code, or a new setup link. After a replacement on a recovery code it can't approve either.
7. A second link, challenge or unconfirmed secret made before a setup, replacement, removal or clear stays dead afterwards. Tested with: two links, setup through one, clear, then the other link.
8. New recovery codes work after 100 wrong ones. A first, replaced and re-added app each start with a clean count of both kinds.
9. Five wrong passwords or codes on the three factor routes end the session, counted together with the other two routes. Each way to get a setup link writes its event.
10. Every row of the table for confirming a setup behaves as written, also a replacement started and confirmed within the same 30 seconds.
11. The flow works in the real app with `pnpm verify`, in light and dark and at phone width.

**Slice 4: checking keys and agents.** Done when:

1. After each listed event the person sees their keys and agents of every workspace, and not again after confirming.
2. An agent approved before a reset and redeemed after it is shown, also when the person confirmed in between, and when it was redeemed between loading the page and confirming.
3. Nobody is asked about keys made more than two minutes after the event only: choosing a first password and then making the first key asks nothing.
4. Someone else's keys never appear. A person who may not revoke is told whom to ask.

## Rollout

- No flag and no new setting. Each slice updates [Security](../architecture/06-security.md), [Operations](../architecture/11-operations.md), [Self-hosting](../guides/self-hosting.md) where a command is new, and [Security tests](../reference/security-tests.md) with `AUTH-06 second_factor`.
- **Going back to an older version:** it refuses every account that has a TOTP seed. So before going back past slice 1, the operator clears those people's second factor. The Operations chapter says so.

## Testing

- **Database tests** through the routes for every row of the outcome tables, and for each way a link, challenge or unconfirmed secret stops working.
- **Unit tests** for TOTP against RFC 6238's vectors, for the wait table at n = 4, 5, 9, 10, 99 and 100, and for reading a recovery code typed in lower case, with spaces, or with O for 0 and I or L for 1.
- **Privileges:** TEN-04 to TEN-07 list the new objects; one person can't read another's recovery codes.
- **SEC-01** as above. `RL-02`, `RL-03`, `AUTH-05` and the existing sign-in tests stay green.
- **Playwright:** one sign-in with a code.

## Technology

One new package, in the web app only: **`uqr`** (MIT, no dependencies; 0.1.3 is from 2026-04-03, checked on the npm registry on 2026-12-23). It turns the `otpauth://` address into a grid that React draws as SVG, so the secret never leaves the browser. Loaded only with the setup page.

## What comes next

Each step is its own PRD, written when the one before it is on `main`.

| Step | Holds | Must also cover |
| --- | --- | --- |
| 3. Passkeys | enrolment and sign-in, RP ID, move to another host | A passkey sign-in switches wrong-code counters back on. With a passkey, removing the authenticator app no longer removes the last factor. `auth_login_lookup` and `second_factor_missing` take the RP ID |
| 4. Recent authentication | the 10-minute default rule, the exemption file, its route test | It applies to every post added to an evergreen pool (`evergreen.mark`), not only the first. Editing a post already in the pool is named as not covered, like the series case |
| 5. Mailed reset and address change | both, with confirm pages | `second_factor_clear` also voids a pending address change |
| 6. Release 2 | enforcement | No upgrade from before release 1 straight to release 2, as in ADR-0096. Steps 2 to 5 are release 1, and their rules start there |

## Decisions

| Decision | Reason |
| --- | --- |
| A signed challenge between password and code | Sending the password twice would count it twice and keep it in the page. A half-open session in the database would need a check on every route |
| Two counters, one per kind | ADR-0098 lets each kind switch the other back on. One shared count would switch both off at once |
| Password and code in the same request for each factor change | It is stricter than the 10-minute window, and needs nothing from step 4 |
| A recovery sign-in may replace the app for 15 minutes | ADR-0098 lets a recovery code with the password do exactly that; asking for a second code adds little |
| Making new recovery codes ends no sessions | No factor changed, and it already needs both |
| The need to check keys is derived from events | ADR-0098's list of columns the app may write holds none for it |
| `POST /password` answers 200 instead of 204 | The page must know whether to go on to the setup. Only Kronaut's own page uses the route |
| No TASK files | As in PRD-008: opening `identity/auth` to factory agents would weaken a protection for little gain |

## Open questions

None.
