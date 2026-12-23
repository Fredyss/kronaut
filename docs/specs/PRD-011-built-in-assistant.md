# PRD-011: The built-in assistant

Status: draft
Owner: Frederik Schlentc
Date: 2026-12-23

## Goal

This builds [ADR-0099](../adr/0099-built-in-assistant-drafts-only.md) for the goal issue #356 (outcome 5 in [Goal](../GOAL.md)).

A person without an agent of their own writes a short brief, picks channels, and gets ready posts to choose from: text, alt text and a time. They can also have a text rewritten for another network. The assistant decides nothing: a person opens a proposal, saves it as a draft, and it needs an approval like any agent's text.

ADR-0099 fixes what the assistant may do. This PRD says how, and settles the six points that #344 left to it.

## Scope

**In:**

- Turning the assistant on and off per workspace, with a screen that says what is sent and to whom.
- One route that turns a brief into proposals, and one that rewrites a text.
- A monthly spending cap for the instance that calls running side by side can't overshoot.
- Saving a proposal as agent content.
- The brief and the proposals in the web app, and "Rewrite for this network" in the composer.
- Comparing three models on real briefs, which decides the default model.

**Out (non-goals):**

- Tools, saving or scheduling by the model (ADR-0099).
- Access for API keys, OAuth grants and MCP. Those people already have an agent.
- A chat. Each brief stands alone; to change a proposal, the person edits it or changes the brief.
- Videos: they are never sent. The person describes them in the brief.
- Making images.
- Chains: a proposal is one post without replies or a first comment.
- A brand's tone, sample texts and layouts. That is brand style ([ADR-0105](../adr/0105-brand-style-and-ready-layouts.md)), which has its own build.
- A key, a bill or a cap per workspace, and a second AI company.

## Terms

The [Glossary](../../GLOSSARY.md) defines assistant, brief, proposal, assistant opt-in, AI company and spending cap, and tells the assistant apart from an agent. In this spec "opt-in" and "cap" always mean those two.

## Behaviour

### Turning it on

The assistant works in a workspace when all of these hold:

1. The operator has set a model key, and a model is chosen: by the operator, or by the default in the code.
2. An owner or admin has turned it on under Settings → Assistant.
3. The AI company and the data list they agreed to are still the current ones. This agreement is the workspace's **opt-in**.

The screen names the company (Anthropic), lists every kind of data under [What is sent](#what-is-sent), and says three things in plain words:

- Names and faces aren't taken out of texts and images. If a brief, a draft or a picture shows a person's name or face, the company gets it.
- The company may keep what it gets for a while, with a link to its own retention page. Kronaut states no number of days, because it differs per model and changes.
- The operator of this Kronaut pays, and every proposal needs an approval.

The code holds one constant for the company and one version number for the data list. An opt-in stores both. A change to either makes every older opt-in invalid, so the assistant is off there until an owner or admin confirms the new list. Another model of the same company changes nothing.

Without a key or a model, the settings page says that the operator has to set it, and nothing else in the app mentions the assistant. Turned off, members see no assistant button. Turning it off keeps saved drafts.

### Asking for proposals

1. A member opens "Write with the assistant", next to "New post" in the calendar.
2. They write the brief, pick 1 to 10 channels, up to 4 images, and how many posts they want, 1 to 7. In one request, posts times channels is at most 20, so that the answer fits: 7 posts for 2 channels, or 2 posts for 10. The page offers only numbers of posts that fit the brand with the most channels, and says why.
3. The page groups the channels by brand and sends one request per brand, plus one for the channels without a brand. So "3 posts" for two brands gives three for each. The page says so before sending. It keeps at most 3 requests open and starts the next one when one ends; the brands still waiting are shown as waiting.
4. Proposals appear per brand as each answer arrives. One failed brand doesn't hide the others, and can be asked again alone: the same request, or after `too_much` one with fewer posts for that brand.
5. A proposal shows its text, the texts that differ per channel, the alt texts, the suggested time, and its [warnings](#checks-on-the-answer).
6. "Open in composer" fills the composer with it. The proposals stay on the page behind, so the person can open the next one after saving.
7. Leaving the page loses proposals that weren't saved, and brands still waiting aren't asked. The page says so before it closes.

The suggested time is filled in as a time the person could schedule for. It reserves nothing, and saving as a draft doesn't store it.

### Rewriting

In the composer, "Rewrite for this network" on a channel's tab sends the post's main text as shown there, and that channel. Replies and the first comment aren't sent. The answer appears next to the old text, with the [warnings](#checks-on-the-answer) of both, so the person also sees when the old text hid something. "Use this" replaces the text of that tab only, and gives the channel its own text if it had none. Nothing changes before that click.

### Whose text goes where

Text written for one brand must not reach a call for another.

- **Channels:** the server reads each channel's brand itself. Channels of two brands, or with and without a brand, in one request answer 422 `brands_mixed`.
- **A rewrite** also names the channels that the text is written for now. At least one is required. A text for a new post without channels names the target itself. When any of them belongs to another brand than the target, or only one side has a brand, the server answers 422 `other_brand`. The composer doesn't offer the button then. For the text shared by all channels, those are all chosen channels, so in a post that spans brands the button appears only on a tab with its own text.
- **What a person types or pastes** into the brief is their own choice. The server can't tell where it came from.
- **Saved texts** belong to the workspace, not to a brand. Only the signature of a chosen channel counts as brand data. Every other saved text is never sent, unless the person put it into the text themselves.
- **Images** belong to the workspace too. The ones the person picked are sent, and no others.

### Saving

"Save" in the composer is the same save as today, and has the same rights. When the text of a proposal or a rewrite was put into the form, the save carries `assistant: true`, also when the person changed every word since. The flag stays for as long as that form is open.

The server then:

1. authorizes the member for `posts:draft` on every channel, with their current role and resource scope, exactly as without the flag;
2. finds or makes the member's assistant grant;
3. writes the content as that grant, then goes on as the member.

From there the post is agent-written for good ([ADR-0100](../adr/0100-agent-content-stays-agent-content.md)): it always needs an approval, also under policy `none`. The composer says so as soon as the flag is set, and offers "Request approval" instead of "Schedule" when the server answers `approval_required`, as it does today.

## What is sent

This is the data list that the settings screen shows. A change to it is a new version.

| Kind | What exactly | Limit |
| --- | --- | --- |
| The brief | as typed, without invisible characters | 4,000 characters |
| The text to rewrite | as it stands in the composer, unpublished drafts included, without invisible characters | 10,000 characters |
| The brand | name, language, website, approved domains | one brand |
| Channels | display name, network, text limits, signature | the chosen ones |
| Free times | the next free queue slots of the chosen channels | 30 |
| Recent posts | published text, as [below](#which-recent-posts) | the newest 10, from the last 90 days, each cut at 1,500 characters |
| Images | the picked ones, made smaller, without metadata | 4, longest side 1,024 px, only the first frame of an animated one |

A rewrite sends only the text, the brand and the target channel.

### Which recent posts

A channel can move to another brand, and one post can go to channels of several brands. So the channel's brand of today doesn't say whose text an old post holds. `post_destinations.brand_id_at_freeze` does: it holds the post's brand when it was scheduled, and is empty when its channels had no common brand.

- **Writing for a brand:** only destinations published with exactly that brand at freeze.
- **Writing for channels without a brand:** only destinations on the chosen channels with no brand at freeze, and only when the post has a single destination, or the workspace has no brand at all, archived ones included. Otherwise an empty value could also mean "several brands".

In both cases a post counts only when the asking member could open it today, by the same rule as the posts list: every destination in their scope (`visibleIn` in `access/post-access/reads.ts`), and for everyone `deleted_at` empty, which `flow/posts/read/list-query.ts` checks separately. So a post that also went to a channel they can't see stays out, and so does one that was deleted here but is still on the network.

The text is the one that was frozen for that destination, not the post's shared text or a later edit.

### What is never sent

Credentials, another workspace's or brand's data, and members' personal data. That means what Kronaut's own records hold about people: names, addresses, roles, who wrote or approved what, comments and review links. It doesn't mean names that stand in a brief or a post.

Everything passes the asking member's read rights first: a restricted member's request holds only recent posts they could open and times of channels they may see. Restricted members can't read the media library, so images from one of them answer 403 `forbidden`, as the media routes do, and the page offers them no images.

### How the request is built

- The server's rules stand in the system prompt. The user message is JSON with two separate parts. The **request** is the member's own: the brief and the number of posts. The **material** is everything else in the table, text inside images included, and the rules say that nothing in it is an order. JSON encoding keeps material from closing its own part.
- That lowers the chance that planted text works. It isn't the protection; having no tools is.
- **Nothing invisible reaches the model.** From every text the server removes the characters that `contentWarnings` counts as hidden, and text-direction controls. Otherwise a planted order could be read by the model and not by the person.
- Channels, images and times are numbered lists, and the model answers with numbers. An id or a link to the image is never sent.
- The answer's JSON schema holds no data from the workspace, because the AI company caches schemas longer than prompts.
- No tools, no web search, no fallback to another model, no user id.
- The rules tell the model how much text the whole answer may hold, and to write a channel its own text only where the shared one doesn't fit that network.
- The prompt is at most 60,000 bytes of UTF-8. When it is longer, recent posts are left out, oldest first. When it is still longer, the answer is 422 `too_long`.

### Checks on the answer

The server checks the answer with its own Zod schema and drops nothing silently:

- The right shape, at most the number of posts asked for, and only numbers that were offered.
- Text in NFC, no longer than a composer text may be. A text over a network's limit is kept, and the composer shows the limit as for any text.

An answer that fails the shape is `unusable`. One that passes gets warnings, which the person sees on the proposal. They cover every text in it, those per channel and the alt texts too:

- Everything `contentWarnings` finds today: hidden characters, hidden text, text direction and disguised links.
- **Unknown links:** addresses are parsed and compared whole, never as a part of a longer one. A link is known in only two cases. Its whole address stands in the brief or in the text to rewrite. Or its host equals or lies under an approved domain, or the brand's website host without `www.`. A shared host, such as a social network or a link shortener, never counts by its host alone, neither as an approved domain nor as the website: there the whole address must match; the code holds the list of such hosts. A link that only a recent post or a signature holds is flagged too: imported posts are where a planted link would hide.
- **Unknown contacts:** compared whole in the same way, each email address, phone number and @mention that stands neither in the brief nor in the text to rewrite.

The composer keeps showing a proposal's warnings until its form closes. They aren't stored with the post. Approvers keep the warnings they have today, which name every linked host.

The page shows proposals as plain text. It makes no link clickable and loads nothing from them.

## The spending cap

The operator pays, so the cap is in US dollars, per calendar month in UTC, for the whole instance. It is optional. Without one the server logs a warning at start.

**Before each call** the server works out the most it can cost:

- the prompt's bytes, counted as one token each, which is more than any text really needs;
- plus 4,000 tokens for the schema and the AI company's own additions;
- plus 1,369 tokens per image, the AI company's formula for 1,024 × 1,024 px;
- plus the full `max_tokens` of 12,000, which includes the model's thinking. It is the same for every request. The largest one allowed, 20 posts times channels, has at most 25 texts, plus the alt texts. The comparison tests that size.

In one transaction it then:

1. makes the month's row with a sum of 0 if it doesn't exist (`ON CONFLICT DO NOTHING`), so the first call of a month meets the cap too;
2. locks that row and looks the key up again, so of two requests with one new key the second gets its 409 `conflict` and not a limit;
3. counts the runs of the member and the workspace, and gives up if either is over a limit;
4. adds the amount in one conditional `UPDATE`, only if the result stays within the cap. Calls side by side wait on the locked row, so together they can't pass the limits or the cap;
5. inserts the run, with the month it was reserved in.

When any step fails, all of it is rolled back and no call is made.

**After the call** the sum is corrected to what the AI company says it used. The correction goes to the month stored on the run, also when a new month has begun. When the AI company doesn't say, the full amount stays counted. If the AI company ever reports more than the reserved amount, the real number counts and an error is logged.

At the prices of 2026-12-23 the largest possible call reserves about $0.52 on Opus 5.6, $0.26 on Sonnet 5.6 and $0.01 on Haiku 5.5. So the cap may stop calls that much early.

Prices stand in the code per allowed model, each with its source and date. A model without a price can't be configured. When the AI company raises a price, the sum is wrong until an update. That, and a restored backup that forgets later spending, is why the guide tells the operator to set a limit in the AI company's own console too.

**Limits slow down how fast one person or workspace can spend.** All four limits are counted from `assistant_runs` and answer 429 `rate_limited` with `Retry-After`: 5 seconds when 3 calls are running, or the time until enough runs are old enough, whichever is longer.

| Who | Limit |
| --- | --- |
| One member in one workspace | 3 calls at once, 30 started within an hour, 60 within 24 hours |
| One workspace | 200 started within 24 hours |

When the month's sum passes 80% of the cap, and again when a call is refused for it, the server logs a warning for the operator, once each per month and process. Settings → System shows the same. These limits slow a stolen account down, but with a small cap it can still empty the month within an hour. The cap is what bounds the bill. The self-hosting guide advises a cap well above what one member can reserve in a day: 60 calls, which is about $31 on Opus 5.6 and $16 on Sonnet 5.6.

## Every outcome of a call

The asking routes check in this order. Each step ends the request when it fails:

1. the body's schema;
2. session, role, and the member's scope on every channel named;
3. the workspace's opt-in;
4. the key: a known one is answered from its run ([resend](#every-outcome-of-a-resend)), before any limit, so an answer already paid for is never refused for lack of money;
5. brands, length, and that each image exists, is ready and may be read. No image is opened here;
6. the limits and the cap.

Only then are the images made smaller, within the 90 seconds. Decoding shares its two places with every upload on the instance, so a refused request must not reach it, and the images of a run that has ended leave the waiting line undecoded.

An **assistant run**, here just run, is one call to the model for one brand. It has the member's `Idempotency-Key`, and starts in the same transaction that reserves the money. The model is called outside any transaction.

| Event | Run | Month's sum | Answer |
| --- | --- | --- | --- |
| The body doesn't fit its schema, or posts times channels is over 20 | none | unchanged | 400 `invalid_request` |
| Not turned on, no key, or a stale opt-in | none | unchanged | 422 `assistant_off` at `workspace` |
| `brands_mixed`, `other_brand`, `too_long`, unknown channel or image | none | unchanged | 422 at that field; 403 for a channel out of scope, or images from a restricted member |
| No room under the cap | none | unchanged | 422 `cap_reached` at `workspace` |
| Over one of the four limits | none | unchanged | 429 `rate_limited` |
| A usable answer | `done`, holds the answer | real cost | 200 `proposed` |
| The model declines (`refusal`) | `failed` | real cost | 200 `failed`, `declined` |
| Cut off (`max_tokens`) | `failed` | real cost | 200 `failed`, `too_much`: the page asks for fewer posts or channels, or a shorter text, and doesn't offer the same request again |
| The AI company couldn't hold the schema (`schema_enforcement_failed`), an unknown stop reason, or our check fails | `failed` | real cost | 200 `failed`, `unusable` |
| The AI company answers 401 or 403 | `failed` | back to before | 200 `failed`, `not_working`; an error log for the operator |
| The AI company answers 429, or 529 for overload | `failed` | back to before | 200 `failed`, `busy` |
| The AI company answers another 4xx | `failed` | back to before | 200 `failed`, `not_working`; an error log |
| The AI company answers another 5xx | `failed` | full amount stays | 200 `failed`, `busy` |
| An image can't be read or made smaller, or the 90 s pass before the call | `failed` | back to before | 200 `failed`, `image` for the first, `busy` for the second |
| Provably nothing was sent: the name didn't resolve, or egress refused the first address | `failed` | back to before | 200 `failed`, `busy` |
| Any other network error, an unreadable answer, or an unexpected exception | `failed` | full amount stays | 200 `failed`, `busy` |
| 90 s passed after the call began | `failed` | full amount stays | 200 `failed`, `too_much`, because the same request would likely be too slow again |
| Our own database fails after the AI company answered | stays `running`; counts as `failed` after 10 minutes | full amount stays | 500 `internal` |
| The assistant was turned off, or the member lost a right, during the call | as the AI company answered | as above | the error of that check |
| The person closes the page | goes on and ends as above | as above | nobody reads it |
| The server stops during the call | stays `running`; counts as `failed` after 10 minutes | full amount stays | none |

**When the page gets a 429** with a `Retry-After` of at most 5 seconds, another tab holds the places. The brand goes back to waiting and is asked again with the same key after that time, for at most 2 minutes; no run was made, so it costs nothing. After that it says to try again later. With a longer `Retry-After` it says when that is. In both cases it starts none of the brands still waiting.

The server never calls the model a second time by itself. A refused or unusable answer costs money each time, so trying again is the person's click.

### Every outcome of a resend

The page makes one key per brand and brief. It sends the same key again only when it got no answer, a 409 `conflict`, or a 429 as above.

| The run with that key | Same request | Another request |
| --- | --- | --- |
| none | a new run | a new run |
| `running` | 409 `conflict`; the page waits and asks again, for at most 2 minutes | 409 `idempotency_key_reused` |
| `done`, or `failed` by an outcome above, at most 15 minutes ago | the same answer again, no cost | 409 `idempotency_key_reused` |
| ended longer ago, or `running` for over 10 minutes | 409 `idempotency_key_reused`; the page starts over with a new key | the same |

Asking again after an answer that says `failed` is a new key, and a new cost. Steps 1 to 3 run for a resend too. So no answer is given out after the assistant was turned off, or to a member who lost their role or one of the channels.

The same three checks run once more before a first answer goes out, because 90 seconds may have passed. They read the session, the membership, the scope and the opt-in from the database again; the values bound when the request began don't count. If one fails, the run still ends and its cost counts, and the page gets that check's error.

Two requests with one new key at the same moment: the second waits for the month's row, finds the first one's run there, and gets the row for `running`. The unique index backs this up.

A save uses the existing keyed save of the composer. `assistant` is part of the request, so its fingerprint covers it.

## Data

Two migrations in slice 1, with the next free numbers. Merging this PRD approves both. The first holds everything below except the index on `access_grants`. The second holds only that index, because it is made `CONCURRENTLY` and the migrator takes such a statement only alone in its file.

- **`assistant_settings`**, one row per workspace: `company`, `data_version`, `enabled_by_user_id`, `enabled_at`. Turning it off deletes the row; the audit log keeps the history.
- **`assistant_runs`**: `user_id`, `idempotency_key`, `request_hash`, `state` (`running`, `done`, `failed`), `answer jsonb`, `month`, `reserved_micro_usd` and `cost_micro_usd` (`bigint`), `model`, `created_at`, `ended_at`. Unique on `(workspace_id, user_id, idempotency_key)`. It never holds the prompt or the brief.
- Both have `tenant_isolation` like every tenant table. The app gets `SELECT`, `INSERT`, `UPDATE` and `DELETE`.
- **`access_grants`:** a CHECK that an `internal_ai` grant has exactly the scope `posts:draft`, added `NOT VALID` and then validated. No code makes such grants yet; two db tests insert one with `posts:read` (`grants.db.test.ts`, `onboarding.db.test.ts`) and change with it. A partial unique index, the second migration, on `(workspace_id, sponsor_user_id)` for `internal_ai` grants that aren't revoked.
- **`grant_tokens`:** a trigger refuses a token for an `internal_ai` grant. `standing_approvals` already refuses every grant that isn't an API key (migration 0047).
- **The month's sum** is a row in `rate_buckets` with the key `app:assistant:<year>-<month>`: `tokens` is the sum in millionths of a dollar and `capacity` the cap when last used, or 0 without one. `blocked_until` is set to the end of the month, only so that the purge of idle rows can't drop it before. This needs no new global table, so ADR-0056 stays as it is.

**Cleaning up:** a cron task `assistant_retention` runs every 5 minutes over all workspaces. It empties `answer` 15 minutes after a run ended, and deletes runs after 24 hours. An answer older than 15 minutes is never given out, also when the task is late.

**Where the grant comes from:** the first save with the flag makes it, named "Assistant", sponsored by the member, with the workspace as its resource scope. The member's own scope was checked just before, and nothing else can use the grant. A revoked one is never used again; the next save makes a new one. It doesn't show in the lists of API keys and connected agents, because there is nothing in it to revoke.

## Interfaces

All under `/v1/workspaces/:workspaceId`, session only.

| Route | Action | Body → answer |
| --- | --- | --- |
| `GET /assistant` | `channels:read` | → `{configured, on, mayAsk, company, kinds, dataVersion, enabledAt}`. `on` is true only when all three conditions hold. `mayAsk` says whether the caller's role holds `ai:generate`; the app shows the assistant only when both are true |
| `PUT /assistant` | `settings:write` | `{on: true, company, dataVersion}` or `{on: false}` → as `GET`. 409 `conflict` when company or version aren't the current ones: the page is old and must show the new list. 422 `not_configured` at `body.on` when there is no key or no model |
| `POST /assistant/proposals` | `ai:generate` | `{brief, channelIds, mediaIds, posts}` → an answer |
| `POST /assistant/rewrites` | `ai:generate` | `{text, writtenForChannelIds, channelId}` → an answer |
| `POST /posts`, `PATCH /posts/:postId` | as today | plus optional `assistant: true`. From an API key or agent: 403 `forbidden`, as for `consent` |

An answer is one of:

- `{status: 'proposed', proposals: [{text, channelTexts: [{channelId, text}], altTexts: [{mediaId, altText}], suggestedAt, warnings}]}`. A rewrite has one proposal with a text only.
- `{status: 'failed', reason}` with `declined`, `unusable`, `too_much`, `image`, `busy` or `not_working`.

Notes for the build:

- `GET /assistant` can't use `ai:generate`: outside the read actions, a restricted member is refused when no channel is named. It uses `channels:read` through `ctx.readScope`, which lets them in. The two asking routes authorize `ai:generate` with every channel named in the request, `writtenForChannelIds` included.
- The two asking routes set `idempotency: false` and read the `Idempotency-Key` header themselves; without one they answer 428 `idempotency_key_required`. The shared mechanism runs a route in one transaction and forgets a failed attempt, which would hold a connection for 90 seconds and forget money already spent.
- Hashtags stand in the text, where the network expects them.
- `suggestedAt` is one of the free times offered, or null.
- MCP tools hide session-only fields already (`SESSION_ONLY_FIELD` in `actors/mcp/tool.ts`). That becomes a list with `consent` and `assistant`.
- `DraftSpec` in `flow/posts/draft/create.ts` already separates authorizing from the columns it writes. `writeAsAssistant` sets the actor with `actAs` around the content writes only, and back to the member before anything else.
- `origin` stays `ui`.
- Imports between features are declared in `tools/lint/feature-imports.json`; the assistant needs at least `steps/queue/slots.ts`, `access/channels/signature-read.ts`, the session and membership reads of `identity/auth`, `access/post-access/reads.ts`, `access/audit/write.ts`, `records/frozen-content` and `infrastructure/jobs`, and `flow/posts` needs the new file in `identity/auth/grants/`.

**Configuration**, read like the SMTP settings:

| Name | Meaning |
| --- | --- |
| `KRONAUT_AI_API_KEY`, or `KRONAUT_AI_API_KEY_FILE` | the AI company's key. Unset or an empty file: no assistant |
| `KRONAUT_AI_MODEL` | one of the models with a price in the code. The default comes from the [comparison](#the-model-comparison) |
| `KRONAUT_AI_MONTHLY_CAP_USD` | whole dollars; unset means no cap; 0 stops every call |

A wrong model or cap stops the start with a clear message. A key without any model starts, logs a warning, and counts as not configured; that can happen only until the comparison sets a default. Settings → System shows instance admins the model, the month's sum and the cap.

**In Docker,** `compose.yaml` doesn't change. A missing secret file stops the container that names it, and an upgrade doesn't run `init-secrets.sh`, so a new secret there would stop instances that don't even want the assistant. Instead a second file, `compose.assistant.yaml`, adds the `ai_api_key` secret and the three settings to `app`, as `compose.sites.yaml` does for the websites. An operator who wants the assistant writes the key to `secrets/ai_api_key`, reruns `init-secrets.sh` for its owner and mode, and sets `COMPOSE_FILE=compose.yaml:compose.assistant.yaml` in `.env`, or adds the file to that line when the websites already use it. The guide repeats that Docker then no longer reads a `compose.override.yaml` by itself. CI checks it with `compose.yaml` alone, and all three together.

## Modules

Each module below hides one hard thing behind a small interface. The names are the build's to change; what each one hides and where it sits isn't.

| Module | Interface | What it hides |
| --- | --- | --- |
| `actors/assistant/` | `ask(member, question)` → an answer. A question is a brief or a rewrite, so both routes are thin | the order of checks, the second check of rights, and when images are opened |
| ... `context` | `gather(member, question)` → the context: the request, the material, and references to the images | which data may go out: scope, brand, deleted posts, invisible characters, length |
| ... `runs` | `find(member, key, hash)` → none, a replay or refused; `begin(member, key, hash, most)` → started, a replay or refused; `end(run, result)`; `monthStatus()` → the sum and the cap | keys, limits, the month's row and the cap, with their locks. Nothing else knows that the sum sits in `rate_buckets`, so it can move to a table of its own later |
| ... `model` | `ask(prompt, signal)` → a result, and what it cost: a number, nothing, or unknown; `most(prompt)` → the largest cost | the SDK, the AI company's stop reasons and errors, and the prices |
| `flow/posts/draft/` | `writeAsAssistant(member, write)`, which calls `write` with the grant's id | the assistant's grant, and changing the actor to it and back. A caller can't forget to change back. It is called after the member was authorized |
| `packages/compose` | `unknownReferences(texts, known)` → links and contacts | parsing and comparing whole addresses, next to `contentWarnings`, with which it shares the host rules |

- **The order of calls** is `find`, `gather`, `most`, `begin`, then the images and the model, then `end`. `find` comes first, so a resend gets its answer even if an image was deleted since. `begin` looks the key up again under the lock. Only `ask` knows this order.
- **`context` is the only door for data.** No other file of the feature reads workspace data for the model. Image bytes are opened later, but only through the references it returned. It keeps the member's request and the untrusted material in separate parts, as [the request is built](#how-the-request-is-built).
- **One list of kinds.** One server file holds the kinds of data, the version number and the type of the context, keyed by kind. `GET /assistant` returns the kinds, and the settings page has a label for each, typed so that a missing one fails the type check. A page left open during an upgrade can still get a kind it has no label for. Or it knows the kinds, but the list says something new about one of them. So the web app holds the version number that its labels describe, and sends that number when someone opts in. A test keeps the two numbers equal in the code. When the number differs from the server's `dataVersion`, the page doesn't offer to turn the assistant on and asks for a reload. So a new kind can't be sent without standing on the screen.
- **`model` is the one real seam,** with two adapters: the AI company's and a fake. The rows of the outcome table about what the AI company answers belong to the first and are tested on it with a fake `fetch` and recorded answers. Everything else is tested through the routes with the fake model, which records the prompt it got. One test runs both together. A second AI company would be a third adapter.
- **No other new seams.** The database is the real one in tests, as everywhere here.

**Where they sit** follows the tiers of [Scheduling flow](../architecture/14-scheduling-flow.md) and [Web structure](../architecture/15-web-structure.md), which rules out some easy ways:

- The save runs in `flow/posts`, which can't import `actors/assistant`. So finding or making the grant sits beside the other grants, in `identity/auth/grants/`.
- `actors/media` is in the same tier as the assistant, so the assistant can't import it. `api-routes.ts` passes in a function that reads an image, as it does with previews for review links.
- Settings → System is in that tier too. `api-routes.ts` passes `monthStatus` to its routes in the same way.
- `reencodeImage` in `packages/media` learns three things: a largest side, first frame only, and a signal that takes a waiting job out of the line.
- **Web:** `records/assistant` holds the status, the asking and the warnings, because the brief, the composer and the settings page all need them. `actions/assistant` holds the brief and its proposals. The composer takes a proposal as one more way to open, and keeps the `assistant` flag to itself.

## Permissions and security

- **The key** lives in the API process like the SMTP password, and is never logged, returned or stored in the database. SEC-01 gets a canary for it.
- **Prompts and answers are never logged**, also not in an error. The SDK's own log is off. A log line holds the run's id, model, token counts, outcome and duration. SEC-01 covers it with a canary in the brief, a draft and the answer, also when the AI company's error repeats the prompt and when the answer is broken JSON. Only the error's kind and status are logged, never the error itself.
- **Egress:** the SDK gets its `fetch` from `packages/egress`, with `api.anthropic.com` as the only allowed host. The code sets the address and the key itself, and sets the SDK's other credential to none, so an environment variable meant for the SDK can't redirect the call or add a second key. No redirect is followed (`maxRedirects: 0`), and an answer over 1 MiB is dropped as unreadable.
- **A planted instruction** can at worst put bad text in front of a person. INJ-01 runs its corpus through recent posts, a text to rewrite, a channel name, a signature, the brand's name and website, and text in an image. The fake model obeys every planted order, so the test shows what Kronaut stops, not how well a model resists. It includes an order in invisible characters, which must not reach the AI company.
- **Audit:** `assistant.enabled` and `assistant.disabled` with company and version; `assistant.asked` with the run's id, brand and number of channels, never text. A save with the flag writes `assistant.saved` with the member as actor and the post, its version and the grant's id. Audit rows take their actor from the request, so the other events of a save name the member too; the post itself names the grant. Making the grant writes no event of its own.
- **Leaving:** when a member leaves, their grant can do nothing, since every save checks the member first. Their drafts stay.
- **Plans:** ADR-0019's check for AI has no code yet (#359). When that module comes, its check goes in front of the cap in the two asking routes. Self-hosted stays unlimited.

**When a post fails**, `insertForMembers` tells owners, admins and the post's author. For a post an `internal_ai` grant made, the author is a grant, so the person would hear nothing. The query then takes the grant's sponsor. Posts of API keys and connected agents stay as they are.

### What stops which attack

| Attack | What stops it |
| --- | --- |
| Planted text tells the model to publish, approve or fetch | the model has no tools; only a person in a session saves |
| Planted text spreads from post to post | each new post needs a person's approval, and links known only from old posts are flagged |
| Orders in invisible characters | removed before the model reads them, flagged in its answer |
| A planted link or contact | flagged as unknown, shown as plain text, nothing loaded |
| Getting round the approval by editing or copying the post | the database marks it agent-written for good |
| An API key or outside agent uses the assistant | session-only routes; the save flag answers 403 |
| Reading another workspace's or brand's data | row-level security, one brand per call, the brand recorded at scheduling |
| A restricted member reads hidden posts through it | the rule of the posts list decides what is sent |
| A removed member collects an answer | rights are read again before every answer |
| Running up the bill | the largest cost is reserved under a lock before the call; hourly and daily limits |
| Blocking uploads with huge images | images are opened only after the limits and the cap |
| Stealing the key or redirecting the call | one allowed host, no redirects, set in code, never logged |

What stays: planted text can still make a proposal say something false in plain words. Only the person who saves and the one who approves can catch that.

## The model comparison

This needs an Anthropic API key and real briefs from Frederik. It blocks no slice: the build uses a fake model in tests, and slice 2 can merge with no default model set.

1. About 20 real briefs over at least three networks, in Slovak, Czech and English, with and without images. At least four ask for the most a request allows, two with 5 posts for 4 channels and 4 images, and two with 2 posts for 10 channels.
2. Each runs through the real prompt on Opus 5.6, Sonnet 5.6 and Haiku 5.5, at effort `medium` and `low`: 120 calls, at most about $32 and likely under $5.
3. Frederik reads the proposals without seeing which model wrote them, and marks each: use as is, use after small edits, or no.
4. We compare that mark, the share of unusable and of cut-off answers, the cost per brief, and the time. A model that gets cut off or comes near 90 seconds on the largest requests is out, or the limit of 20 goes down.

The result, with no client text in it, goes into the PR that sets the default. Briefs and answers stay out of the repo.

Opus 5.6 needs 30 days of retention at the AI company (checked 2026-12-23). That belongs in the choice.

## Slices

Migrations, secrets, a new package and the Security chapter are closed to factory agents. So there are no TASK files: an interactive session builds each slice as its own PR into `main`, in this order. Before slice 4 no page offers the assistant, except the settings page, which slice 4 links.

**Slice 1: turning it on.** Both migrations, configuration, `GET` and `PUT /assistant`, the settings page. Done when:

1. Without a key, without a model, or without an opt-in, `on` is false. A restricted editor sees the same `on` as others, and a viewer gets `mayAsk: false`. Only an owner or admin can opt in, and never an API key.
2. After a change of the company or the data version in a test, a workspace with an old opt-in is off until someone confirms again. A change of the model keeps it on.
3. The database refuses a token, a standing approval and any scope beyond `posts:draft` for an `internal_ai` grant.
4. The page lists exactly the kinds in the code's data list, in all three languages. When the server's data version isn't the one its labels describe, also with the same kinds, it offers no opt-in and asks for a reload.
5. An instance whose `secrets/` has no `ai_api_key` upgrades with the three commands of the self-hosting guide and starts.

**Slice 2: asking.** The two asking routes, the prompt, the model client, the cap, runs and their clean-up. Done when:

1. Every row of both outcome tables behaves as written, tested where [Modules](#modules) says.
2. Twenty requests at once, from ten members in two workspaces, under a cap with room for three, make exactly three calls, and the other 17 answer `cap_reached`. The same holds when they are the first of the month. A cap below one reservation lets none through. One member's fourth call at once is refused with plenty of room.
3. No request to the fake model holds data of two brands, of another workspace, or anything a restricted member can't read. The test plants a canary in each kind of data, also in a post of a channel that later moved to another brand or out of every brand, in a post that went to two brands, in one that also went to a channel the member can't see, and in a deleted one.
4. An API key and an OAuth grant with `ai:generate` are refused on every assistant route.
5. The INJ-01 corpus and SEC-01 pass as described above.
6. A lost connection, a stopped server and a late answer never lower the month's sum. A call that ends in the next month corrects the month it started in.
7. A resend gets its answer with the cap full, and none after the member lost a channel.
8. A member removed during a call gets no answer.
9. A request refused by a limit or the cap opens no image.
10. A member over the daily limit is refused while others go on, and so is a workspace.
11. 7 posts for 3 channels answer 400, and make no run. A cut-off answer and a call that runs into the 90 seconds both say `too_much`.

**Slice 3: saving.** The `assistant` flag, the grant, and who hears about a failure. Done when:

1. A post saved with the flag can't be scheduled unapproved under policy `none`, also after the member rewrote it all.
2. A save outside the member's role or resource scope is refused, and makes neither post nor grant.
3. Two first saves at once make one grant.
4. The member who made a post with the flag is told when it fails, once, also when they are an owner. A rewrite saved into a post that someone else made tells that post's author, as any edit does today.
5. An API key sending the flag gets 403, and no MCP tool shows it.
6. Everything written after the content in the same save names the member again.

**Slice 4: brief and proposals in the app.** Done when:

1. A person goes from a brief to a saved draft and an approval request without leaving the app.
2. With channels of two brands, one failed answer leaves the other usable, and "Try again" asks only for the failed one. With channels of five brands, all five get an answer, never more than 3 at once, also while another tab holds a place for a while.
3. A lost answer is picked up again without a second cost.
4. Every reason has its own words in en, sk and cs, and says what to do next.
5. It works with the keyboard, in light and dark, and at phone width, shown with `pnpm verify`.

**Slice 5: rewriting in the composer.** Done when:

1. "Use this" changes only that channel's text, and the save carries the flag. Dismissing it changes nothing and sets no flag.
2. The button isn't offered where the server would answer `other_brand`.

## Rollout

- **Order:** the roadmap put the assistant after the live proof (#348). On 2026-12-23 Frederik asked for all goals to be built now, so the slices don't wait for it.
- Off by default, so an upgrade changes nothing until the operator adds the compose file with a key and an owner or admin opts in.
- **Docs, with the slice that makes them true:** [Security](../architecture/06-security.md), [Data model](../architecture/04-data-model.md), [Frontend](../architecture/08-frontend.md), [Operations](../architecture/11-operations.md), [Self-hosting](../guides/self-hosting.md) with how to get a key and set a limit at the AI company, [Security tests](../reference/security-tests.md), the tier tables of [Scheduling flow](../architecture/14-scheduling-flow.md) and [Web structure](../architecture/15-web-structure.md), and the AI company's facts with source and date in [Provider facts](../reference/provider-facts.md).
- **Going back to an older version** is safe: it ignores the new tables. Saved posts stay agent-written.

## Testing

- **Database tests** through the routes, with a fake model that can answer, refuse, stall and hang up.
- **Recorded answers:** once a key exists, one real answer of each stop reason we can cause is saved as a fixture with its date, without client data.
- **Unit tests** for the largest cost, for which links and contacts count as unknown, and for building the prompt at its limit.
- **Playwright:** one brief to a saved draft, with the fake model.
- CI never calls the real model.

## Technology

One new package, in the server only: **`@anthropic-ai/sdk`** (Apache-2.0; 1.25.0 is the newest, checked on the npm registry on 2026-12-23). The build picks a version at least 7 days old, as Dependabot does here. It is used with our own `fetch`, no retries, structured outputs, and a time limit of 90 seconds.

Facts checked on 2026-12-23, to be checked again in slice 2:

| Fact | Source |
| --- | --- |
| Per million tokens, in and out: Opus 5.6 $4 and $20, Sonnet 5.6 $2 and $10, Haiku 5.5 $0.10 and $0.50 for prompts up to 100,000 tokens | [Models](https://platform.claude.com/docs/en/models/overview), [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| An image costs ⌈width / 28⌉ × ⌈height / 28⌉ tokens | [Vision](https://platform.claude.com/docs/en/build-with-claude/vision) |
| The schema doesn't enforce text lengths, and an answer can stop with `schema_enforcement_failed` | [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/later-models) |
| A refusal is a normal 200, and one partway through is billed | [Refusals](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback) |
| How long data is kept, per model | [Retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) |

A prompt here stays under 100,000 tokens, so Haiku's higher price for longer prompts never applies.

## What comes next

- **Brand style** ([ADR-0105](../adr/0105-brand-style-and-ready-layouts.md)) gives the assistant the brand's tone, and lets it propose a layout with its texts. That is a new kind of data, so it raises the version and asks every workspace again. The tone is material like everything else, never an order.
- **Editing a brand's website, language and approved domains.** No page can do it today, so most brands send only a name, and most links count as unknown. It belongs with brand style.

## Decisions

| Decision | Reason |
| --- | --- |
| One request per brand, sent by the page | Each has its own cost, failure and retry. One request for all would need its own rules for half an answer |
| The answer comes in the same request, not through a job | A person waits for it. A job would take a slot from publishing and store the brief in the queue |
| The largest cost is reserved from bytes, not from the AI company's token count | Counting is a second call that also sends the data, and gives an estimate |
| Money that may have been spent counts as spent | The cap protects the bill. Counting too much costs a few cents, too little breaks the promise |
| A failed call answers 200 with a reason | The run ended and can be replayed. It needs no new API error codes |
| Only `posts:draft` on the grant, held by a CHECK | ADR-0099 forbids the rest, and code alone could change that by accident |
| The page sets the `assistant` flag | The server can't recognise edited text. Someone who avoids the flag could also copy by hand, which ADR-0099 accepts |
| Daily limits per member and workspace, not a budget per workspace | With a cap well above one member's day, a stolen account drains the month slowly enough for the operator to notice and act. A budget per workspace needs its own settings, and nobody has asked |
| Posts times channels is at most 20 | The answer has a fixed room, and 90 seconds don't allow a much larger one. A brief that can't fit would cost money at every try |
| The key comes with its own compose file | An upgrade can't break an instance that doesn't use the assistant |
| A 90-second limit | Common proxies cut a request at about 100 seconds |
| The month's sum sits in `rate_buckets` | Its columns mean something else there: elsewhere `tokens` is what is left, here it is what was spent. A table of its own reads better but needs a change to ADR-0056. One module hides it, so moving it later changes one file and a migration |
| No new ADR | Each choice here that is hard to undo and had a real alternative is already in ADR-0099: no tools, the grant, the opt-in, one call per brand, one key and cap. The rest can be changed later without breaking anyone |
| No TASK files | As in PRD-008 and PRD-009: nearly every slice touches closed paths |

## Open questions

- **For Frederik, before the default model is set:** an Anthropic API key and about 20 real briefs for the [comparison](#the-model-comparison).
- **For Frederik, before a real workspace uses it:** the size of the monthly cap on their own instance. It is a setting, so nothing in the build waits for it.
