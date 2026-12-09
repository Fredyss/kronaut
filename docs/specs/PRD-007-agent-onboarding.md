# PRD-007: Agent onboarding

Status: done (merged in #234)
Owner: Frederik Schlentc
Date: 2026-12-03

## Goal

A person who just set up Kronaut wants their own agent to write, get approved and publish a first post. Today the API keys page shows only the bare MCP address, and every client wants its own configuration format, so people copy headers by hand from the [Connect an agent guide](../guides/connect-an-agent.md) and get them wrong. Nothing in the app tells a new owner what is left to do. After this PRD:

- The API keys page has a **Connect an agent** section with ready configurations for Claude Code, Claude Desktop, Cursor (and any client that reads the common MCP JSON), Codex and Grok through the xAI API.
- Owners and admins see a short checklist on the home page until their first agent post is published: channel, API key, the agent's first draft, its first approval and its first published post.

This moves Outcome 1 in [Goal](../GOAL.md) (an agent does the whole job) and the first-release criterion that a self-hoster gets from an empty server to an agent run.

## Scope

**In:**

- The **Connect an agent** section on the API keys page, replacing the **MCP address** card: the address, a client picker, the configuration for the chosen client with a copy action, and an option to add the Cloudflare Access headers.
- A note in that section that MCP has no upload tool: an agent uploads files it holds through the REST API with the same key (ADR-0086).
- A read route for the checklist's progress: `GET /v1/workspaces/:workspaceId/onboarding`.
- The first-run checklist on the home page (the calendar) for owners and admins, dismissible, hidden once every step is done.
- English, Slovak and Czech copy.

**Out (non-goals):**

- Putting the real API key into a configuration. Configurations show a placeholder; the key is shown once in its own dialog and stays there.
- A "test connection" button or any server call from the section.
- Tracking whether an agent ever connected (`last_used_at`), and a step for the approval policy.
- Storing the dismissal on the server. It is kept in this browser only.
- Showing the checklist to editors, contributors, viewers or clients.
- Changing the API key dialog, the key list or any route other than the new one.
- Changes to [Connect an agent](../guides/connect-an-agent.md) (done at spec time).

## Behaviour

### Normal path

**Connect an agent** (API keys page, owners and admins, who are the only ones who see that page's content today):

1. The section shows the workspace's MCP address, `<page origin>/v1/workspaces/<workspaceId>/mcp`, as the **MCP address** card does today, with the same hint text and a **Copy address** action.
2. Below it, five client buttons, in this order: **Claude Code**, **Claude Desktop**, **Cursor and other clients**, **Codex**, **Grok (xAI API)**. Exactly one is selected; **Claude Code** is selected first. Choosing one shows its configuration.
3. A checkbox **My server is behind Cloudflare Access**, unchecked at first. Checked, every configuration also sends the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers.
4. The chosen configuration is shown as code with a **Copy configuration** action and a one-line hint saying where it goes (below).
5. Under the configurations, one line: an agent uploads image or video files it holds through the REST API with the same key; MCP adds media only from a link.

The configurations, where `ADDRESS` is the MCP address. The JSON blocks below are shown compact for reading; the exact text is `JSON.stringify(value, null, 2)` of that value, with keys in the order shown. Shell and TOML are exactly as shown. No configuration ends with a newline. The Cloudflare additions apply only with the Cloudflare option:

**Claude Code** (a shell command; hint: run it in a terminal; it adds Kronaut for you in the current project):

```sh
claude mcp add --transport http kronaut ADDRESS \
  --header "Authorization: Bearer <your API key>"
```

with CF, two more lines, each ending the previous line with ` \`:

```sh
  --header "CF-Access-Client-Id: <service token id>" \
  --header "CF-Access-Client-Secret: <service token secret>"
```

**Claude Desktop** (hint: add a custom connector under Customize → Connectors with this address, authentication "No sign in" and the request header `Authorization` with the value `Bearer <your API key>`; if Claude refuses a header name, put this configuration in `claude_desktop_config.json` instead):

```json
{
  "mcpServers": {
    "kronaut": {
      "command": "npx",
      "args": ["mcp-remote", "ADDRESS", "--header", "Authorization:${KRONAUT_AUTH}"],
      "env": { "KRONAUT_AUTH": "Bearer <your API key>" }
    }
  }
}
```

(as `JSON.stringify(value, null, 2)` prints it, so each array item on its own line). With CF, `args` gains `"--header", "CF-Access-Client-Id:${CF_ACCESS_CLIENT_ID}", "--header", "CF-Access-Client-Secret:${CF_ACCESS_CLIENT_SECRET}"` after the Authorization pair, and `env` gains `"CF_ACCESS_CLIENT_ID": "<service token id>"` and `"CF_ACCESS_CLIENT_SECRET": "<service token secret>"` after `KRONAUT_AUTH`. The header value has no space after the colon on purpose: mcp-remote's documentation says some clients don't escape spaces in `args`, so the value with its space goes in `env`.

**Cursor and other clients** (hint: in Cursor, `.cursor/mcp.json` in the project or `~/.cursor/mcp.json`; other clients that read MCP JSON take the same `url` and `headers`):

```json
{
  "mcpServers": {
    "kronaut": {
      "url": "ADDRESS",
      "headers": { "Authorization": "Bearer <your API key>" }
    }
  }
}
```

With CF, `headers` gains `"CF-Access-Client-Id": "<service token id>"` and `"CF-Access-Client-Secret": "<service token secret>"` after `Authorization`.

**Codex** (hint: add it to `~/.codex/config.toml` and set `KRONAUT_API_KEY` to your key in the shell that starts Codex; with Cloudflare, also `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET`):

```toml
[mcp_servers.kronaut]
url = "ADDRESS"
bearer_token_env_var = "KRONAUT_API_KEY"
```

With CF, a third line: `env_http_headers = { "CF-Access-Client-Id" = "CF_ACCESS_CLIENT_ID", "CF-Access-Client-Secret" = "CF_ACCESS_CLIENT_SECRET" }`.

**Grok (xAI API)** (hint: add it to the `tools` list of a request to the xAI Responses API; xAI calls the server from its cloud):

```json
{
  "type": "mcp",
  "server_url": "ADDRESS",
  "server_label": "kronaut",
  "headers": {
    "Authorization": "Bearer <your API key>"
  }
}
```

With CF, `headers` gains `"CF-Access-Client-Id": "<service token id>"` and `"CF-Access-Client-Secret": "<service token secret>"` after `Authorization`.

**First-run checklist** (home page, above the calendar toolbar):

1. Shown to a member whose role is owner or admin, while at least one step is open and the member has not hidden it in this browser.
2. Title **Get your agent posting**, a count "**N of 5 done**", and five steps in this order:
   1. **Connect a channel**: done when the workspace has a channel that is not disconnected. Links to Channels.
   2. **Create an API key**: done when the workspace has an API key that is neither revoked nor expired. Links to Settings → API keys.
   3. **Let your agent write a draft**: done when an API key of the workspace ever created a post. Links to Settings → API keys (where Connect an agent is).
   4. **Approve your agent's post**: done when a post an API key created has an approved approval request, or a destination scheduled under a standing approval. Links to the Inbox.
   5. **See it published**: done when a destination of a post an API key created was ever published. No link.
3. A done step shows a check and the text "Done" for screen readers; the first open step is marked as the current one.
4. **Hide** removes the checklist at once and for good in this browser, for this member and workspace.
5. When every step is done, the checklist is gone; nothing replaces it.

### Edge cases

| Case | Expected result |
| --- | --- |
| No workspace data yet (`me` loading) | Neither the section nor the checklist renders anything |
| Progress request still loading or failed | No checklist (no spinner, no error) |
| Every step done | No checklist |
| Steps done out of order (a published agent post but the key was revoked since) | Each step shows its own state; the count counts done steps; the current step is the first open one |
| Channel disconnected later | Step 1 opens again (steps 1 and 2 read the current state, steps 3 to 5 read history) |
| Post created by a key was deleted later | Steps 3 to 5 stay done |
| Post created by Kronaut's own AI (an `internal_ai` grant) | Does not count; only `api_key` grants count |
| Member is editor, contributor, viewer or client | No checklist; the route answers 403 for them |
| API key calls the route | 401 `unauthenticated`, as for every session-only route |
| Browser storage unavailable (private mode, blocked) | Hide still removes the checklist until the page reloads |
| Hidden in one workspace | Other workspaces and other members on the same browser still see theirs |
| Cloudflare option toggled | The shown configuration changes at once; the chosen client stays |
| Copy fails (no clipboard permission) | The "Couldn't copy" toast; nothing else changes |
| A different page origin (opened through a private address) | The address uses the page origin, as today; the hint already says to use the public one |

### Errors

| Failure | What the user sees | What the system does |
| --- | --- | --- |
| Progress route fails or times out | No checklist | Nothing; the query retries as other queries do |
| Copy to clipboard fails | Toast "Couldn't copy. Select the text and copy it yourself." | Nothing |
| Route called by a member without `grants:manage` | (Not reachable from the UI) | 403 `forbidden`; an API key gets 401 |

## Data

No new tables, columns or migrations. The route reads existing data:

- `social_accounts.status` (`<> 'disconnected'`),
- `access_grants` (`kind = 'api_key'`, `revoked_at IS NULL`, `expires_at` null or in the future),
- `posts.created_by_grant_id` joined to an `api_key` grant, including soft-deleted posts,
- `approval_requests.state IN ('approved','revoked')` for such a post (revoked can only follow approved), an `audit_events` row `destination.scheduled` with `args_summary.approval_source = 'standing'` for such a post (it outlives a later unschedule, so the step stays done),
- `post_destinations.state = 'published'` for such a post.

The browser keeps the hidden flag in `localStorage` under `kronaut:onboarding-hidden:<workspaceId>:<userId>` with the value `1`.

## Interfaces

New route, through `defineRoute` and `authorize()`, registered in `api-routes.ts`, with `pnpm gen:api` output committed:

```ts
defineRoute({
  id: 'onboarding.get',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/onboarding',
  auth: 'session',
  action: 'grants:manage',
  params: z.object({ workspaceId: z.string() }),
  response: z.object({
    channel: z.boolean(),
    apiKey: z.boolean(),
    agentDraft: z.boolean(),
    agentApproved: z.boolean(),
    agentPublished: z.boolean(),
  }),
  summary: "Read the workspace's first-run progress",
  tags: ['onboarding'],
});
```

The description says what each flag means, as in Behaviour. Each flag is one existence check; the route writes nothing.

Web: a pure function that builds a configuration, `agentConfig(client, { address, cloudflare })`, and the checklist's pure state, `checklistSteps(progress)`, are the parts tests check directly (exact shapes in the tasks).

## UI

- **Connect an agent** replaces the **MCP address** card on Settings → API keys, inside the same card style. The card title becomes **Connect an agent**. The address, hint text and the existing string for the hint stay.
- Client buttons are toggle buttons (`aria-pressed`), one group with the label **Agent client**.
- The configuration is a `<pre><code>` block that wraps long lines.
- The checklist is a card above the calendar toolbar, full width of the main column, with the title, the count, the steps as a list, and **Hide** as a quiet button at the top right.

Copy (English; Slovak and Czech written fresh, with plural variants for the count):

| Key purpose | English |
| --- | --- |
| Section title | Connect an agent |
| Client group label | Agent client |
| Client names | Claude Code · Claude Desktop · Cursor and other clients · Codex · Grok (xAI API) |
| Cloudflare checkbox | My server is behind Cloudflare Access |
| Copy actions | Copy address · Copy configuration |
| Copy toasts | Copied. · Couldn't copy. Select the text and copy it yourself. |
| Claude Code hint | Run this in a terminal. It adds Kronaut to Claude Code in the current project. |
| Claude Desktop hint | In Claude, open Customize → Connectors and add a custom connector with this address. Choose "No sign in" and add the request header Authorization with the value "Bearer" followed by your API key. If Claude refuses a header, put this configuration in claude_desktop_config.json instead. |
| Cursor hint | In Cursor, save this as .cursor/mcp.json in your project or as ~/.cursor/mcp.json. Other clients that read MCP JSON take the same url and headers. |
| Codex hint | Add this to ~/.codex/config.toml and set KRONAUT_API_KEY to your API key in the shell that starts Codex. With Cloudflare Access, also set CF_ACCESS_CLIENT_ID and CF_ACCESS_CLIENT_SECRET. |
| Grok hint | Add this to the tools list of your request to the xAI Responses API (https://api.x.ai/v1/responses). xAI calls your server from its cloud, so the address must be reachable from the internet. |
| Placeholder note | Replace <your API key> with a key from the list above. A key is shown only once, when you create it. |
| Upload note | MCP adds media only from a link. To upload files it holds, an agent calls the REST API with the same key. |
| Checklist title | Get your agent posting |
| Count | {done} of 5 done (plural variants) |
| Steps | Connect a channel · Create an API key · Let your agent write a draft · Approve your agent's post · See it published |
| Done (screen readers) | Done |
| Hide | Hide |

Literal configuration text (commands, JSON, TOML, file names, header names, placeholders) is not translated.

## Permissions and security

- The route is session-only with action `grants:manage`, which owners and admins hold and no API key can hold (ADR-0084 and `NEVER_GRANTABLE_ACTIONS`). It returns booleans only: no names, ids, counts or times.
- Reads go through `withTenant()`, so a workspace sees only its own rows.
- No configuration contains a real secret: the key and service-token values are placeholders. The address is built in the browser from the page origin and the workspace id, as today.
- The section text never asks the person to paste a key into a chat.
- The hidden flag in `localStorage` holds no personal data beyond the ids already in the URL and the `me` answer.

## Limits

- The route runs five existence checks with `EXISTS` / `LIMIT 1`; it reads no unbounded set.
- The checklist adds one request on the home page for owners and admins, and none once hidden or done: the query is not even sent then.

## Rollout

- No flag. The route ships first (TASK-021). The section (TASK-022) has no dependency and can be built in parallel. The checklist (TASK-023) needs the route's SDK function.
- Build after PRD-005 has merged to main: PRD-005's TASK-015 also changes the API keys page, and this PRD's section must sit beside its standing-approval controls, not conflict with them. TASK-022 does not change `settings-page.tsx`.

## Testing

- **Route (DB test):** each flag turns true only with its own data; a fresh workspace answers all false; an `internal_ai` grant's post doesn't count; a revoked or expired key doesn't count for `apiKey`; a deleted agent post still counts; an editor gets 403; an API key gets 401; another workspace's data never counts (TEN-01).
- **Configurations (unit):** each of the five clients with and without Cloudflare matches the exact text above for a given address.
- **Section (component):** Claude Code is selected first; choosing a client shows its configuration and hint; the Cloudflare checkbox changes the shown configuration; Copy configuration writes exactly the shown text.
- **Checklist (component):** shown for owner and admin with an open step; not for editor; count and current step; Hide removes it and stores the flag; hidden flag present on load → not shown and no progress request; all done → not shown.

## Technology

None. `mcp-remote` is a third-party command the user runs on their own machine; Kronaut does not depend on it.

## Defaults for the unforeseen

- Follow the existing API keys page and the calendar page for layout, spacing and components.
- When unsure whether to show something to a non-manager, don't.
- When unsure about a configuration format, keep the exact text above; it was checked against the client's official documentation on 2026-12-03 (sources in Decisions).
- Choose the stricter check for every done condition (for example `api_key` grants only).

## Decisions

| Decision | Reason |
| --- | --- |
| Placeholders, not the real key, in configurations | The key is shown once in its own dialog; copying it into more places in the page (and the clipboard) widens where it leaks. It also keeps TASK-022 out of `settings-page.tsx`, which PRD-005 changes |
| Claude Desktop: Connectors UI first, `mcp-remote` configuration as the fallback | Custom connectors accept fixed request headers ("Request headers", support.claude.com/en/articles/11175166, checked 2026-12-03), but the article doesn't say whether `Authorization` or the Cloudflare header names are accepted; mcp-remote (github.com/geelen/mcp-remote README) works with any header |
| Header value through `env` in mcp-remote | The mcp-remote README: some clients don't escape spaces inside `args` |
| Claude Code `claude mcp add --transport http … --header` | code.claude.com/docs/en/mcp, checked 2026-12-03 |
| Codex `url` + `bearer_token_env_var` + `env_http_headers` | Codex MCP configuration docs (learn.chatgpt.com/docs/extend/mcp, reached from developers.openai.com/codex/mcp), checked 2026-12-03; `codex mcp add` has no documented header flag |
| Grok as an xAI Responses API `mcp` tool with the key in `headers` (added 2026-12-08, after this PRD was done) | xAI remote MCP docs (docs.grok.com/developers/tools/remote-mcp), checked 2026-12-08: `server_url`, `server_label`, `headers`. The docs don't say whether `authorization` gets a `Bearer ` prefix, so the full header goes in `headers`. The owner checks it once against the live API |
| Cursor as plain `url` + `headers`, labelled with other clients | The common MCP JSON shape, as in the existing guide. Cursor's own docs could not be fetched on 2026-12-03 (they redirect elsewhere), so no Cursor-only syntax such as `${env:…}` is used; the owner checks it in Cursor once |
| Checklist for owners and admins, through `grants:manage` | They create keys and connect channels; the action exists, keys can never hold it, and no new action is needed |
| Five steps: channel → key → agent draft → approval → published | Owner's choice (2026-12-03): the steps of an agent run in the guide; no policy step, no "agent connected" step |
| Steps 1–2 current state, steps 3–5 history | A disconnected channel or revoked key really blocks the agent again; a first draft, approval or publish happened and stays done |
| Standing approval counts for step 4 | Since ADR-0084, a key can schedule without a per-post approval; that is the same milestone |
| Dismissal in `localStorage` | No migration for a one-time hint; the checklist also disappears by itself once done |
| No loading or error state for the checklist | It is a hint; a spinner or error on the home page would be noise |
| Route in a new server feature `actors/onboarding`, the checklist in web `records/onboarding` | The route reads tables only and nothing imports it (actors); the calendar view imports the checklist, so it sits in a lower web tier |

## Open questions

None.
