# PRD-018: Passkeys

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-28

## Goal

This is step 3 of [ADR-0098](../adr/0098-second-factor-sign-in.md). Steps 1 and 2 are on `main`: attempt limits and password notices, then the authenticator app and recovery codes (PRD-009, now deleted; the [Security](../architecture/06-security.md) chapter holds how it works).

A code from an authenticator app can be phished: a fake page asks for it and uses it within seconds. A passkey can't, because the browser only offers it to the real host. After this PRD a person signs in with a fingerprint, a face or a device PIN, without typing a password or a code. The app offers that first.

Setting one up stays voluntary until step 6.

## Scope

**In:**

- Signing in with a passkey alone.
- Confirming with a passkey wherever the app asks for password and code today.
- Adding, naming and removing passkeys, as the first factor or a further one.
- Every rule that asks "does this account have a second factor?" counts passkeys.
- What happens to passkeys when the instance moves to another host.
- Which signature algorithms are accepted, and how one is retired.

**Out (non-goals):**

- Everything in steps 4 to 6 of [What comes next](#what-comes-next). Each change here still takes its proof in the same request.
- Signing off posts. A sign-off key (ADR-0096) is another key for another purpose.
- Offering passkeys inside the email field (autofill). It needs a fresh challenge on every load of the sign-in page; the button does the same with one more click.
- Telling the password manager about a removed passkey (the browsers' signal methods). The page asks the person to delete it there.
- Attestation, and any list of allowed devices.
- Related Origin Requests. ADR-0098 lets a move end sign-in passkeys.

## Terms

The [Glossary](../../GLOSSARY.md) changes in slice 1:

- **Passkey** (new): a key on a person's device or in their password manager that signs them in to Kronaut after a fingerprint, a face or a PIN. Kronaut keeps only its public half. The one that signs off posts is a sign-off key, never just a passkey. Avoid: key alone (that is an API key).
- **Second factor:** what a person proves besides, or instead of, their password: a passkey, a code from an authenticator app, or a recovery code.
- **Recovery code:** one of ten codes, each good for one sign-in with the password when the passkey or the authenticator app is gone.
- **Step-up:** confirming who you are before approving. A passkey does it alone; otherwise the password, with a code when an authenticator app is set up.

In this plan:

- A passkey **counts** when it was made for the host in `KRONAUT_PUBLIC_URL` and its algorithm is still accepted. Any other is **stale**: it opens nothing, but the account still has a second factor.
- An account's second factor is **working** (an authenticator app that isn't switched off, or a passkey that counts), **stuck** (only a switched-off app or stale passkeys), or **none**. Password alone opens a session only at **none**.

## Behaviour

### Signing in

1. The sign-in page shows "Sign in with a passkey" above the email and password. It is hidden where the browser has no passkeys or the page is open on an IP address.
2. The browser shows the passkeys it has for this host. The person picks one and unlocks it. They type nothing.
3. A valid answer opens a full session, recorded as `passkey` and as just authenticated. Both wrong-code counters go back to zero and on.
4. Anything else answers one general message: "That passkey didn't work. Try again or use another way to sign in." Nothing shows whether the passkey or the account exists.

**With a password** on an account that has a passkey: the answer is `code_required` as today, and `methods` may now also hold `passkey`. The second page then offers the passkey, the authenticator code and the recovery code, in this order, each only if the account has it. The passkey button there starts the same sign-in as on the first page. The challenge of the password step isn't used for it.

The waits after wrong passwords and codes never hold up a passkey. Only the limit of 30 requests a minute per address applies.

### Confirming in an open session

The dialog that asks for password and code today offers the passkey first when the account has one that counts. It is enough alone, for:

- step-up before approving, and the other places that ask for it;
- changing the password. The current password isn't asked for then, so someone who forgot it can set a new one. The new one must still differ from it (422 `unchanged`), and is compared with it only after the passkey was accepted. Otherwise a stolen session could test guesses without them being counted;
- every factor change below, and new recovery codes.

**A password alone no longer confirms anything on an account that has a passkey,** also when it has no authenticator app.

A failed passkey answer doesn't count towards the five failures that end a session, because there is nothing to guess.

### Adding a passkey

| The account's second factor | Who may add one |
| --- | --- |
| none | a session with the 15-minute right, as for the authenticator app: from the first password of a new account, or a setup link and the password. Any other gets 403 `setup_link_needed` |
| working | any session of the person, with a passkey that counts, or password and authenticator code, in the same request; or a session opened with a recovery code within the last 15 minutes |
| stuck | a session opened with a recovery code within the last 15 minutes. Without a recovery code only the CLI helps |

The setup page offers "Passkey (recommended)" and "Authenticator app". Then:

1. The person names it. The field starts with "Passkey" and the next number that no passkey in the list has; one of another address stays in the list, so it counts too.
2. The browser asks where to keep it and unlocks it.
3. **First factor:** the page shows ten recovery codes, as with the authenticator app. Every other session ends, this one gets a new cookie, counts as opened with `passkey` and as just authenticated.
4. **A further one:** no new codes and no session ends. Codes come with the first factor.
5. The right to set up ends in the same transaction. The person gets an email.
6. A further one added with proof leaves the session as just authenticated, as an accepted proof does in the setup of the app today.

A passkey added on a recovery code leaves the session as `recovery_code`: it can't approve until the person confirms, which the new passkey can do. The page then offers to remove the lost factor. Only that removal ends the other sessions, for example on a lost phone, so the page says so.

Adding an **authenticator app** beside a passkey follows the same table and rules 4 to 6. Replacing an app works as today and makes new codes; a passkey may prove it.

A person can have at most ten passkeys that count. Stale ones aren't in that number, or ten of them would lock out someone who can only add and not yet remove.

### Seeing, naming and removing

Settings → Account lists each passkey with its name, when it was added, when it was last used and whether the password manager syncs it. A stale one says that it was made for another address and can be removed. The first algorithm that is retired adds "No longer accepted". A new name needs proof like the other changes: with swapped names, a stolen session could make the owner remove the wrong one.

| Change | Needs | Effect |
| --- | --- | --- |
| Rename a passkey | a passkey that counts, or password and authenticator code | the new name, nothing else |
| Remove a passkey | a passkey that counts (also the one being removed), or password and authenticator code | that passkey is gone; other sessions end, this one gets a new cookie and loses its right to set up; email |
| Remove the authenticator app | the same | the app and its counter are gone; the rest as for a passkey |

- **If another factor stays,** the answer holds ten new recovery codes and the old ones stop working (ADR-0098). The page shows them once.
- **If none stays,** the recovery codes and both counters go too.
- **A person who must have a second factor** can't remove one when no working one would stay: 422 `second_factor_needed`. The authenticator app can now go when a passkey that counts stays, and the other way round.

### Moving to another host

Each passkey stores the host it was made for. After `KRONAUT_PUBLIC_URL` moves, all of them are stale:

- the browser no longer offers them, because it compares the host itself;
- password and authenticator code, or password and recovery code, still sign in. A person who had only passkeys signs in with a recovery code and adds a new one within 15 minutes;
- `kronaut user second-factor-missing` lists everyone without a working second factor.

The Self-hosting guide says before a move: have everyone check that they still have recovery codes.

**The warning on a bare domain** comes before the first passkey, because signed publishing will need a host below it and that move ends these passkeys. A host with two labels (`example.com`) always gets it. One with three (`app.example.com`, `example.co.uk`) can't be told apart without a list of public suffixes, so the page names the host and says: "If this is your whole domain, with nothing of yours in front of it, …". It is only a text; nothing is refused.

### Being asked, and checking keys and agents

- The bar "Add a second step" shows for a person who must have a working second factor and has none.
- The check of keys and agents comes after a first factor, a removal and a clear, as today. A further passkey or app doesn't ask for it, because it takes nothing from anyone.

### When everything is lost

`kronaut user clear-second-factor` also deletes every passkey. `kronaut user second-factor-link` refuses an account that has any passkey, stale ones included, as it does one with an app.

## Every outcome

### Signing in with a passkey

A refusal opens nothing, and the answer is the same whichever check fails first. What needs the lock is judged last.

| Event | Effect | Answer |
| --- | --- | --- |
| Challenge forged, expired (5 minutes), for another purpose, or from before a restore | none | 401 `unauthenticated` |
| Unknown passkey, stale one, or an account that was erased | none | the same 401 |
| User handle missing or of another account | none | the same 401 |
| Wrong signature, origin, host, algorithm or type; from a frame of another site; no user verification; or "may sync" isn't what was stored | none | the same 401 |
| The passkey was removed, or the operator cleared the account, while the request waited for the lock; or the challenge expired, or a restore came, during that wait | none | the same 401 |
| The same answer sent twice, also at once | the second finds the used challenge under the row lock | one 200, one 401 |
| Stored and new counter both zero: the device has no counter | nothing to judge | 200 |
| A passkey that can't sync, with a counter above zero on either side, whose new one isn't higher | writes `auth.passkey_counter`; nothing is locked | the same 401 |
| A synced passkey whose counter doesn't go up | the higher value stays | 200 |
| All right | session, both code counters to zero and on, counter, sync state and last use stored, `auth.login_succeeded` | 200 `signed_in` |
| The process dies before the commit | none | none; the person tries again |
| The answer gets lost after the commit | an unused session stays until it expires, as with a password | the person signs in again |
| More than 30 requests a minute from one address | none | 429 |

A 401 for an unknown passkey comes a little sooner than one for a wrong signature. That tells only someone who already has the 16 or more random bytes of its id.

### Confirming with a passkey

| Event | Effect | Answer |
| --- | --- | --- |
| Right passkey of this person | `reauthenticated_at` moves for a step-up; `auth.passkey_used` uses the challenge up; counter, sync state and last use stored | as for a right password and code |
| Any refusal above, or another person's passkey. A missing user handle is fine here, because the session names the person and the request listed their passkeys; a wrong one is refused | none, except `auth.passkey_counter` as above; doesn't count towards the five | 422 at `body.passkey`, `passkey_refused` |
| Challenge from another session, already used, or older than a password or factor change | none | the same |
| Right passkey, but the change itself is refused (`unchanged`, `second_factor_needed`) | the challenge is used up, nothing else changes | that 422 |
| Password without a right authenticator code, on any account that has a second factor, stuck ones included | failure of the session +1. A wrong code after the right password also counts for the app, as today | as for a wrong password on that route |
| Password and a code, but the account has no app | failure of the session +1; no code is counted | the same |
| No proof at all on an account with a second factor, and no right to set up | none; not counted | 422 `proof_needed` |
| Both a passkey and a password in one request | none | 400 `invalid_request` |

### Adding a passkey

| Event | Effect | Answer |
| --- | --- | --- |
| Right answer | stored; first or further as above | 200 with the recovery codes, or `null` |
| Challenge expired, forged, from another session, or older than a password or factor change; or the 15-minute right it stood on is over | nothing stored | 422 at `body.passkey`, `setup_expired`; the page starts again |
| An algorithm that wasn't offered | nothing stored | 422 `passkey_unsupported`. Apple's password app was seen making an ES256 key for a page that didn't offer it, so the server checks |
| Anything else wrong with it, or an id that is already stored for anyone | nothing stored | 422 `passkey_refused` |
| The device already holds one for this account | the browser refuses | the page says so |
| The person closes the browser's window | nothing stored | the page stays; trying again uses the same challenge where a proof was given for it, so nobody has to prove it twice, and a new one on the 15-minute right |
| The person leaves the page before or while the browser's window is open | nothing stored | the page doesn't open the window, or closes it, and sends nothing |
| The same answer sent twice | the first moves the account's state on | one 200, one 422; after a first factor the second gets 401, because the cookie is new |
| The answer gets lost after a first factor was stored | the passkey works, the codes were never seen | the session's new cookie is lost too, so the sign-in page says that the change may be done and where to look; the person makes new codes. When only the body got lost, the page itself says so. No answer within a minute counts as lost. The server can still be working on a lost change, so only a session that works a minute after it was sent proves that no cookie was lost |
| The page is loaded again before the answer came or the codes were saved | the passkey may work | the page, or the sign-in page, says that the change may be done and to make new codes. When a password change was open as well, the sign-in page names both |
| The session ends elsewhere while new codes are on the screen | the codes work | the page keeps them until the person has saved them, then asks to sign in |
| The answer gets lost after another passkey joined | the passkey works | the page says so and starts again with a new proof and a new challenge, which names that passkey, so the device says it holds one already and doesn't replace it |
| Ten passkeys that count already | nothing stored | 409 `conflict` with `passkey_limit`; the page asks to remove one first |

## Which algorithms

In December 2026 the ground moved. NIST asked organizations on 3 December to "aggressively accelerate" the move to post-quantum cryptography, and will publish an earlier end date for today's algorithms. Chrome stops trusting certificate authorities with P-256 keys on 15 March 2027. OWASP's passkey guide now treats P-256 as broken and Ed25519 as deprecated, on second-hand reports: nobody has shown a break in public. Most phones make P-256 (ES256) passkeys and nothing else today.

| Order offered | Why |
| --- | --- |
| ML-DSA-87, ML-DSA-65, ML-DSA-44 | post-quantum. One password manager makes them today; others have announced them |
| ES384 | the classical curve OWASP and NSA still name; some security keys have it |
| RS256, 2048 bits or more | Windows Hello needs it |
| ES256 | last. Without it, iPhones and most Android phones could have no passkey at all |

Ed25519 isn't offered.

- **Accepting ES256 is still the safer choice.** To use a weakness in P-256 an attacker needs the public key, which only Kronaut's database holds. A phished code needs nothing but a fake page.
- **Each passkey stores its algorithm,** inside its public key, and one list in the passkey module says what is offered and what is accepted.
- **Retiring one** is a small PR of its own: first it is no longer offered, and the page asks its owners to add a new passkey. The device may do that beside the old one or in its place, so the page then offers to remove the old entry. Later it is no longer accepted, and those passkeys turn stale. That step gives `auth_login_lookup` and `second_factor_missing` the list too. OWASP names 31 December 2027 as the last day for ES256. If someone shows a real break, it goes at once.
- **Codes don't depend on any of this:** the authenticator app and recovery codes use only HMACs. So the page suggests a second way to sign in beside a passkey.

## Data

Slice 1 adds one migration, with the number the queue gives it.

- **`user_passkeys`:** `id`, `user_id → users ON DELETE CASCADE`, `credential_id bytea` (unique over the instance, at most 1023 bytes), `public_key bytea`, `algorithm integer`, `rp_id text`, `name text` (1 to 60 characters), `sign_count bigint`, `synced boolean` (may sync at all, fixed), `backed_up boolean`, `transports text[]`, `created_at`, `last_used_at`. Row security `self_only`. The app gets `SELECT`, `INSERT`, `DELETE` and `UPDATE (name, sign_count, backed_up, last_used_at)`, as in ADR-0098.
- **`auth_lookup_passkey(p_credential_id bytea)`** returns `user_id` and `public_key` of a person who isn't erased. The algorithm is in the key; the host is read under the lock. The app may call it before the actor is known.
- **`auth_login_lookup(p_email_normalized text, p_rp_id text)`** returns `user_id`, `password_hash` and `second_factor`: `working`, `stuck` or `none`.
  - The one-argument version stays for servers that still run the older image, and **returns no password hash for an account with a passkey and no authenticator app.** An older server knows no passkeys and would let such an account in with the password alone; without a hash it refuses. Slice 5 of [PRD-010](PRD-010-credential-broker.md) drops it.
- **`second_factor_missing(p_rp_id text)`** returns the people who must have a second factor and have neither a passkey for that host nor an authenticator app that is switched on, and **`second_factor_clear(p_user uuid)`** deletes passkeys. Their signatures stay.
- TEN-04 to TEN-07 in `packages/db/test/privileges.sql` list the new objects.
- `erase_person` of [PRD-012](PRD-012-export-and-erasure.md) deletes passkeys. Whichever of the two merges second adds it.

**Events.** No new factor event, so the partial indexes and everything bound to the newest factor event keep working. `user.second_factor_added`, `…_replaced` and `…_removed` gain `factor` (`passkey` or `totp`) in their detail, and `further: true` for one added beside another. The check of keys and agents skips `further`, as it skips a first password.

**The user handle** that WebAuthn asks for is the 16 bytes of the user's id. It holds nothing about the person. PRD-016's sign-off keys must use another one (its plan now says so), so that neither key overwrites the other on a shared host.

**The challenge needs no table:**

- It is 16 random bytes, an expiry of 5 minutes and an HMAC under the new purpose key `passkey-challenge/v1`. The browser signs exactly these bytes and sends them back in its answer, so the page holds no second token.
- The HMAC also covers the purpose and what it is bound to. A challenge for one purpose is worth nothing for another:

| Purpose | Bound to |
| --- | --- |
| sign in | the last restore |
| confirm | the user, the session, the account's state (password, newest factor event, last restore) |
| add | the same, and whether proof or the 15-minute right allowed it |

- **Works once:** a passkey sign-in writes the first 128 bits of the challenge's SHA-256 into `auth.login_succeeded`, and every accepted confirmation writes them into a new event `auth.passkey_used`, also where the route itself stores nothing. Under the lock on the user's row, a second use finds it. The lookup reads all of the person's events, because a limit by time would rely on the server's and the database's clocks agreeing. This is how setup links work today. Adding needs no such mark, because storing the passkey changes the account's state.

**Locks:** the signature is checked before any lock, with the key from `auth_lookup_passkey`, so a request without a valid passkey can't hold up anyone's account. Then the user's row is locked and the clock and the passkey are read again. Under the lock the whole challenge is judged once more (its expiry at that time, what it is bound to, whether it was used), then the host and the counter. So a request that waited gains nothing from the wait. The user's row still comes before any session row.

## The modules

| Module | Interface | What it hides |
| --- | --- | --- |
| `infrastructure/passkeys` (new) | `creationOptions`, `requestOptions`, `readNewPasskey(answer, {host, origins, challenge})`, `readAnswer(answer, {host, origins, challenge, find})`. `challenge` is the caller's check of the signed bytes and `find` gets the public key for an id. Both reads return what to store, or a reason; they never throw for bad input | the library and the checks it lacks, the order challenge → key → signature, the algorithm list, attestation |
| `identity/auth/one-time-tokens/passkey-challenge.ts` | `issueChallenge(purpose, binding, now)`, `readChallenge(…)` | the format, the HMAC, expiry |
| `identity/auth/passkeys/` (new) | its routes, and for the proof below `checkPasskey(answer)` before the lock, whose result `provePasskey(trx, account, session, checked)` needs under it | the table, used challenges, the counter rule |
| `second-factor/account.ts` | `LockedAccount` gains `secondFactor: 'working' \| 'stuck' \| 'none'` and `app: 'on' \| 'off' \| 'none'` | seeds, switched-off kinds, stale passkeys |
| `proof.ts` | `Proof` becomes `{password, code?}` or `{passkey}` | which one is enough for which account |

- **One place decides whether an account has a second factor.** Each place left over would let a password alone through for an account with only a passkey.
  - Twelve comparisons of `seed` with `null` ask it today: in `sign-in.ts`, `routes.ts`, `proof.ts`, `reauth.ts`, `setup-link.ts`, `setup-link-routes.ts`, `change-routes.ts` and `setup-routes.ts`. Slice 1 moves them all to `secondFactor`. Only whether an app is added or replaced, and what `/v1/me` says about it, asks `app`.
  - Four more ask it without `seed`: `state.ts` (`totp_kek_version`), `codes.ts` (offers `totp` whenever it isn't switched off), `endSetupRight` in `factor-store.ts` (always writes `totp`) and the CLI's `second-factor.ts` (`totp_enabled`). Slice 1 moves these too.
  - In the web app, `app-shell.tsx`, `password-dialog.tsx`, `password-form.tsx`, `proof-form.tsx`, `setup-page.tsx` and `second-factor-card.tsx` ask for the authenticator app. The dialog and the password form move in slice 2, the others in slice 3.
  - A structure test lets only `account.ts`, `factor-store.ts` and the code check in `codes.ts` read `seed`, `totp_kek_version`, `totp_secret_ciphertext` or `totp_enabled` (since slice 5 of PRD-010 `seedId` and `totp_seed_id`).
- **One module checks every passkey.** PRD-016's broker uses `infrastructure/passkeys` for sign-off keys with its own origins and host, so the two can't drift apart. It knows no database, session or person.

## Interfaces

All under `/v1/auth`, except the last. `answer` is the JSON form of what the browser returns, at most 32 KB, a limit in the body's schema: a post-quantum passkey that signs its own registration needs about 17 KB.

| Route | Auth | Body → answer |
| --- | --- | --- |
| `POST /login/passkey/options` | public | → `{options}` |
| `POST /login/passkey` | public | `{passkey: answer}` → `{status: 'signed_in', userId}` |
| `POST /login` | public | `methods` may hold `passkey`, and `appOff` says that there is an app but it is switched off |
| `POST /passkey-proof/options` | session | → `{options}`, listing the person's passkeys that count; 409 when there is none |
| `POST /reauthenticate`, `/password/change`, `/totp/start`, `/totp/remove`, `/recovery-codes` | session | `{passkey: answer}`, or `{password, code?}`. `code` becomes optional on all five, so that a missing one counts as wrong instead of 400. `/password/change` keeps the name `currentPassword`, and `newPassword` stays beside either proof |
| `POST /passkeys/options` | session | proof, or nothing with the right → `{options}` |
| `POST /passkeys` | session | `{passkey: answer, name}` → `{id, recoveryCodes: string[] \| null}` |
| `GET /passkeys` | session | → `{items: [{id, name, createdAt, lastUsedAt, synced, state}]}`; `state` is `counts` or `other_host`; the first retirement adds `retired`. `host`, beside `items`, is the host new passkeys are made for, or `null` where there can be none |
| `PATCH /passkeys/{id}` | session | `{name}` and proof → 204 |
| `POST /passkeys/{id}/remove` | session | proof → `{recoveryCodes: string[] \| null}` |
| `POST /totp/confirm`, `/totp/remove` | session | `recoveryCodes` may be `null`; `remove` answers 200 instead of 204 |
| `GET /v1/me` | session | already in slice 2, because the dialogs need it: `secondFactor` gains `state` (`working`, `stuck`, `none`) and `passkeys: {counting, stale}` |

- The two public routes join `public-routes.json` and the `auth` family of the address limit. `POST /login/passkey` gets the same-origin check of a write with a cookie, so another site can't sign a visitor in to a stranger's account.
- None of these routes is idempotent, because answers can hold recovery codes.
- `passkey` joins the id prefixes as `pky`.
- Options ask for a discoverable passkey (`residentKey: 'required'`), `userVerification: 'required'` and `attestation: 'none'`. Adding sends as `excludeCredentials` the person's passkeys for this host whose algorithm is still offered, so a device can replace one that is being retired. Signing in sends no list, so the request says nothing about any account.
- Where `KRONAUT_PUBLIC_URL` is an IP address, or `http` on anything but `localhost`, the options routes answer 409 `conflict`, those for signing in and adding with `passkey_no_host`, and Settings says why.
- `SecurityNoticeJob.notice` gains `passkey_added` and `passkey_removed`, already in slice 1: an older worker drops a notice it doesn't know. Slice 3 adds `app_added` and `app_removed`, for an app beside a passkey, `first_passkey_added` and `last_passkey_removed`, because after these the usual mails would say something wrong about the password. `passkey_removed` now says that new recovery codes were made.

## Permissions and security

- **All changes are the person's own** (`SELF_ACTION`). No role sees or changes another member's passkeys, and no API key, agent or MCP tool reaches these routes.
- **Never logged or stored in a job:** an answer, a challenge or a recovery code. SEC-01 covers each with a canary.
- **A synced passkey is as safe as the password manager's account.** ADR-0098 accepts that; the list shows which ones sync.
- **A hijacked session** can't add a passkey without proof. One opened with a recovery code can for 15 minutes, as it can replace the app today, and the email tells the person.
- **A script injected into the app** could show a real passkey prompt and use the answer. No sign-in method stops that; the content policy does.
- **A leaked backup** holds public keys. That is harmless while the algorithm holds, and the reason ES256 has an end date.
- **A restore** brings back removed passkeys as the backup held them. The CLI already tells the operator to have people check their factors.

## Slices

`apps/server/src/identity/auth/**` is closed to factory agents, so there are no TASK files. An interactive session builds each slice as its own PR into `main`, in this order. Until slice 3 nobody can add a passkey, so slices 1 and 2 change nothing a person sees. If an instance has to go back from slice 3, slice 2 knows passkeys already.

**Slice 1: passkeys count.** The migration, `infrastructure/passkeys`, the challenge, `secondFactor` in every place that asks, signing in, the CLI commands. Done when:

1. An account with only a passkey opens no session with the password alone, through any route: sign-in, a password reset, a setup link.
2. Every row of the table for signing in behaves as written.
3. An account with only stale passkeys is `stuck`: password alone opens nothing, a recovery code does.
4. A passkey sign-in works while both the password and the codes wait, and switches a switched-off kind back on.
5. The one-argument `auth_login_lookup` returns no hash for an account with a passkey and no app, and the server image before this slice then refuses the sign-in.
6. The CLI lists, refuses and clears as written; `AUTH-06` tests stay green for accounts without a passkey.
7. An answer in any other format than `none` or a self-signed `packed`, a frame of another site, a short RSA key and a changed "may sync" are refused, although the library accepts some of them.
8. No request leaves the server while a passkey is checked, also for one that carries certificates.

**Slice 2: confirming with a passkey.** The proof, its routes and the dialogs. Done when:

1. Every row of the table for confirming behaves as written, on each of the five routes that take a proof today.
2. A password alone confirms nothing on an account that has a passkey.
3. An answer for one session, purpose or account is refused for another.
4. A person changes a forgotten password with a passkey.
5. A copy of an answer that waits for the lock until the challenge has expired is refused, here and at sign-in.

**Slice 3: adding and managing them.** The setup page, the account page, the sign-in button, the mails, the warning on a bare domain. The code page then tells a switched-off app from one that was never there, and the mail about switched-off codes names the passkey too. Done when:

1. A password alone never leads to a first passkey: a session without the right gets 403.
2. Every row of the table for adding behaves as written.
3. A new account goes from its first link to a passkey and recovery codes, signs out, and signs in with the passkey alone.
4. Removing follows the table: the last working factor stays for a person who must have one, and new recovery codes come when another factor stays.
5. After the host changes, old passkeys show as made for another address and don't count, and a person who had only those gets back in with a recovery code and adds a new one.
6. A further passkey ends no session and asks for no check of keys and agents.
7. The whole flow works in the real app with `pnpm verify`, in light and dark, at phone width and with the keyboard alone.

## Rollout

- No flag and no new setting. Each slice updates [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Operations](../architecture/11-operations.md), [Self-hosting](../guides/self-hosting.md) and [Security tests](../reference/security-tests.md), which gains `AUTH-07 passkey`.
- **Going back to a version from before slice 1:** accounts with a passkey and no authenticator app can't sign in there, because the database gives that version no password hash. The operator clears their second factor or goes forward again. An account with both signs in with password and code.
  - A session that is still open on the older version knows no passkeys, so there the password alone confirms. Every session has to end before going back. These accounts' second factor has to be cleared first, because the older `kronaut user reset-password` prints a dead link for them.
  - Since slice 5 of [PRD-010](PRD-010-credential-broker.md) this way back is closed for everyone: only a restored backup from before it helps.
- **Going forward past slice 1 in one step:** every older server must be stopped before the first passkey is added. One that is still running would accept the password alone in an open session, or in a sign-in that began just before. The compose setup runs one app container and replaces it, so this holds there; the Self-hosting guide says it for anyone who runs more.

## Testing

- **Database tests** through the routes for every row of the three tables, with a small software authenticator in the test folder that signs with each offered algorithm. PRD-016 uses the same one.
- **Unit tests** for `infrastructure/passkeys` with recorded answers and one changed field each: type, challenge, origin, host, frame, user verification, algorithm, short RSA key, counter, certificates.
- **Playwright** with Chromium's virtual authenticator: add, sign out, sign in, remove.
- **By hand before slice 3 is called ready:** an iPhone, an Android phone, Windows Hello and one security key. The first deployed instance is the place, because passkeys need HTTPS. Until that is possible, slice 3's PR says so.

## Technology

Two new packages, both MIT:

- **`@simplewebauthn/server` 14.2.1** checks the answers. OWASP advises against writing this check oneself. It checks type, challenge, origin, host, presence, user verification and signature.
  - **`infrastructure/passkeys` adds what it doesn't** (tried with 14.2.1): it refuses `crossOrigin: true` and any `topOrigin`, a wrong user handle and a changed "may sync". It also refuses RSA keys under 2048 bits, which is this plan's own rule, and a key whose kind, curve or length isn't that of the algorithm it names. The library throws for a synced passkey whose counter falls, so the counter is judged under the lock instead.
  - It brings about 20 small packages, all under allowed licences, most for attestation certificates that Kronaut doesn't ask for.
  - It can fetch revocation lists named in such a certificate. That would be a request to an address a stranger chose, past `packages/egress`. So `infrastructure/passkeys` lets only the formats `none` and `packed` without certificates reach the library, never starts its metadata services, and a test holds that nothing is fetched.
  - `readNewPasskey` passes only the algorithms offered; the library's own default list isn't used.
- **`@simplewebauthn/browser` 14.2.0** (no dependencies, 14 KB before compression) turns options and answers into JSON, also in browsers that can't do it themselves. Loaded only when a person uses a passkey.

Sources, checked 2026-12-28: [WebAuthn Level 3](https://www.w3.org/TR/webauthn-3/), read from W3C's repository; [OWASP Passkey Security](https://cheatsheetseries.owasp.org/cheatsheets/Passkey_Security_Cheat_Sheet.html); [NIST's statement of 3 December 2026](https://www.nist.gov/pqc/nist-statement-implications-recent-research-cryptographic-security); [Chromium on algorithms](https://chromium.googlesource.com/chromium/src/+/cff8ad5/content/browser/webauth/pub_key_cred_params.md); [who makes which passkeys](https://www.corbado.com/blog/are-passkeys-quantum-safe); [Apple's ES256 passkeys](https://developer.apple.com/forums/thread/792675); [the package](https://github.com/MasterKale/SimpleWebAuthn) and its registry entry. Node 24.24 makes and checks ML-DSA keys (tried here); slice 1 tries it in the image's own version and offers ML-DSA only if it works there.

## What comes next

Each step is its own PRD, written when the one before it is on `main`.

| Step | Holds | Must also cover |
| --- | --- | --- |
| 4. Recent authentication | the 10-minute default rule, the exemption file, its route test | It applies to every post added to an evergreen pool (`evergreen.mark`), not only the first. Editing a post already in the pool is named as not covered, like the series case. A passkey proves it alone |
| 5. Mailed reset and address change | both, with confirm pages | `second_factor_clear` also voids a pending address change. An account that is `stuck` has a second factor, so it may ask for a mailed reset |
| 6. Release 2 | enforcement | No upgrade from before release 1 straight to release 2, as in ADR-0096. Steps 2 to 5 are release 1, and their rules start there. What happens to a person who must have a second factor and is `stuck` |

## Decisions

| Decision | Reason |
| --- | --- |
| ES256 is accepted, last in the order and with an end date | Without it most phones could have no passkey, and people would stay on codes that can be phished |
| The challenge is signed, not stored | ADR-0098 fixes the tables. Setup links already work once this way |
| A device-bound passkey whose counter stands still is refused, and the account isn't locked | It may be a copy. The person has another way in, and an answer that only came late works on the next try |
| A synced passkey's counter is not judged | Several devices share it, and most report zero |
| A passkey may replace the current password when changing it | ADR-0098 counts a passkey as recent authentication for the person's own password |
| Renaming needs proof, but sends no email | A swapped name could make the owner remove the wrong passkey. It changes no access, so there is nothing to warn about |
| Removing any factor makes new recovery codes when another stays, also for a stale passkey | ADR-0098 says so for every removal. One rule is easier to keep than an exception |
| A further factor ends no session | ADR-0098 names the first, a removal and a replacement. Adding needs proof already |
| An older server gets no password hash for passkey-only accounts | The other way to go back safely would depend on the operator remembering it |
| No autofill and no signal methods yet | Both are comfort. Each adds cases to a page that must not fail |

## Open questions

None.
