# Connect an agent

From a running server to a post your own agent wrote, you approved and Kronaut published. It takes a server set up as in the [Self-hosting guide](self-hosting.md) and about fifteen minutes.

The public pages for customers are in `apps/docs/content/agents/`. When a fact here changes, change it there too.

**What an agent can and can't do:** with an API key it reads your channels and brands, writes drafts, adds media, asks for approval, schedules approved posts and reads the results. It never approves, connects a channel or changes a setting. Those stay with a signed-in person.

## 1. Connect a first channel

Bluesky is the shortest: it needs no developer app.

1. **Register it once,** in the folder with `compose.yaml`:

   ```sh
   docker compose run --rm cli kronaut provider-app register bluesky
   ```

   `KRONAUT_PUBLIC_URL` must be public HTTPS with no port number.
2. **Connect:** sign in, open **Channels**, select **Add channel**, then **Connect Bluesky**. You can enter your handle (`yourname.bsky.social`) or leave it empty. You sign in on Bluesky and come back with the channel connected.

Any other network works the same once its app is registered ([Self-hosting guide, §5](self-hosting.md#5-provider-apps)).

## 2. Create an API key

Open **Settings → API keys** and select **Create API key**.

- **Name:** the agent that will use it.
- **What the key may do,** for the whole job:

  | Tick | The agent can then |
  |---|---|
  | See posts | connect at all, check and preview drafts, read the result |
  | See channels, See brands, See groups | find where it can post |
  | Create and edit drafts | write and change drafts |
  | Upload media, See media | add an image or a video from a link and get its id back; make an image from one of your brand's layouts, for a key with access to the whole workspace |
  | Submit posts for approval | ask you to approve |
  | Schedule posts | schedule a post you approved |
  | Cancel scheduled posts | take a scheduled post back |
  | See analytics | read a post's numbers, and which posts did best |

  An agent sees only the tools its key allows. Leave a permission out and the tool isn't offered.
- **Access:** the whole workspace, or only the brands and channels you choose.

The key starts with `kro_` and is shown once. A key never gets more than your own role allows.

## 3. Point the agent at Kronaut

The same page shows the **MCP address** of the workspace:

```
https://kronaut.example.com/v1/workspaces/ws_…/mcp
```

Give the agent that address and these headers:

| Header | Value |
|---|---|
| `Authorization` | `Bearer kro_…` |
| `CF-Access-Client-Id`, `CF-Access-Client-Secret` | your Cloudflare service token, when Access protects the server ([Self-hosting guide, §3](self-hosting.md)) |

Most MCP clients take a remote server as an address plus headers. In a client that reads a JSON file it looks like this; the key names differ from client to client, so check your client's own documentation:

```json
{
  "mcpServers": {
    "kronaut": {
      "url": "https://kronaut.example.com/v1/workspaces/ws_…/mcp",
      "headers": {
        "Authorization": "Bearer kro_…",
        "CF-Access-Client-Id": "…",
        "CF-Access-Client-Secret": "…"
      }
    }
  }
}
```

**Grok (xAI API):** xAI's Responses API calls remote MCP servers itself. Add Kronaut as a tool in the `tools` list of your request to `https://api.x.ai/v1/responses`. The headers go in `headers`, not in `authorization`, because xAI's docs don't say whether `authorization` gets a `Bearer ` prefix (remote MCP docs, docs.grok.com/developers/tools/remote-mcp, checked 2026-12-08):

```json
{
  "type": "mcp",
  "server_url": "https://kronaut.example.com/v1/workspaces/ws_…/mcp",
  "server_label": "kronaut",
  "headers": { "Authorization": "Bearer kro_…" }
}
```

**Chat apps sign in instead of using a key.** Give the app the MCP address and choose OAuth. It sends you to Kronaut, where a workspace owner or admin ticks what it may do, the same permissions as a key, and selects **Allow** ([ADR-0088](../adr/0088-oauth-sign-in-for-mcp-clients.md)). The server needs the setup in [Self-hosting guide, Chat apps](self-hosting.md#chat-apps-oauth-sign-in). **Settings → API keys → Connected agents** lists and revokes connected apps, and the first-run checklist counts a connected app as its key step. A chat app can't hold a standing approval, so its posts always wait for a person's approval.

**Connect an agent** on **Settings → API keys** shows the steps or the configuration for each of these (official docs checked 2026-12-21; the Claude app 2026-12-30):

| App | How it connects | Where you add Kronaut |
|---|---|---|
| Claude app (web, desktop, mobile) | sign-in | **Add to Claude** on the card opens Claude's **Add custom connector** window with the name and address filled in; the person confirms there (claude.com/docs/connectors/building/directory-vs-custom). By hand: claude.ai/customize/connectors → **Add** → **Add custom connector**, sign-in method **OAuth** or **Sign in now**, whichever Claude shows. On Team and Enterprise an owner adds it under Organization settings → Connectors, and members select **Connect** among their connectors instead of using the button (claude.com/docs/connectors/custom/add-unlisted, support.claude.com/en/articles/11175166). |
| Claude Desktop | key | `claude_desktop_config.json` (Settings → Developer → Edit Config), running `mcp-remote` with the `Authorization` header. Use it behind Cloudflare Access while `ACCESS_EXEMPT_AGENT_AUTH` is off, where the Claude app can't sign in. |
| ChatGPT | sign-in | chatgpt.com/plugins → **+** → **Add custom MCP server**, authentication OAuth (developers.openai.com/api/docs/guides/developer-mode). |
| Gemini app | sign-in | gemini.google.com → Settings → **Connected Apps** → **Add a custom app**. Only personal Google accounts in the US, aged 18 or over (support.google.com/gemini/answer/17209137). |
| Grok app | sign-in | grok.com/connectors → **New Connector** → **Custom**. xAI doesn't document how it signs in (docs.grok.com/grok/connectors). |
| Claude Code | key | `claude mcp add --transport http` with the `Authorization` header. |
| Cursor | key | `.cursor/mcp.json` or `~/.cursor/mcp.json`, `url` and `headers` (cursor.com/docs/mcp). |
| Codex | key | `~/.codex/config.toml`, `url` and `bearer_token_env_var` (learn.chatgpt.com/docs/extend/mcp). |
| Hermes Agent | key | `~/.hermes/config.yaml`, `url` and `headers`, with the key in `~/.hermes/.env` (hermesagent.com/docs/user-guide/features/mcp). |
| Grok (xAI API) | key | the `tools` list of a Responses API request, as above. |

- **Claude Code, Cursor, Codex and Hermes Agent can sign in too,** instead of using a key, where the client offers OAuth: Kronaut accepts their loopback redirects to `localhost`, `127.0.0.1` and `[::1]` on any port ([ADR-0097](../adr/0097-localhost-is-a-loopback-redirect.md)). The card shows the key setup for them, which also works behind Cloudflare Access.
- **Meta Muse isn't listed:** Meta's help pages don't describe custom MCP connectors (checked 2026-12-21). It is added once a live test shows how it connects.

- **After the server was restored from a backup** every key and connected agent is paused: its requests get `403` with `grant_paused`. An owner or admin confirms it on **Settings → API keys**, or revokes it. Standing approvals are confirmed one by one, after their agent.
- **Only the public address works.** A LAN address, a Tailscale name or `localhost` gets 403, also from the same machine.
- **No sign-in window with a key:** the key is the whole login.
- **Keep the key out of chat.** Put it in the client's configuration or a secret store, never in a prompt. With Grok, your program adds the key to each request from its own secret store.

**Check it without an agent:**

```sh
curl -sS https://kronaut.example.com/v1/workspaces/ws_…/mcp \
  -H "Authorization: Bearer $KRONAUT_API_KEY" \
  -H "CF-Access-Client-Id: $CF_ACCESS_CLIENT_ID" \
  -H "CF-Access-Client-Secret: $CF_ACCESS_CLIENT_SECRET" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

It answers with the tools the key may use. `401` means the key is wrong or revoked. `403` means the key lacks See posts, its owner left the workspace, or the address or the Cloudflare policy is wrong.

## 4. Let the agent write a post

Ask it in plain words, for example: "Draft a post for my Bluesky channel about our new opening hours and ask me to approve it for tomorrow at 9:00."

What it does, tool by tool:

1. `list_channels` and `get_brand_context`: where it can post, your signatures and templates, and each brand's style.
2. `get_analytics_summary`, when it should plan from what worked: the totals, each channel's numbers and the ten best posts of a range of days. Ask, for example: "Which posts did best last month? Plan three more like them."
3. `draft_campaign`: one draft with a destination on each channel. `add_media_from_url` first when the post has an image or a video; the link must be `https`. `make_brand_image` when it should be an image in your brand's style. A post with such an image always needs your approval, or a standing one, even if you add the image to it yourself.
4. `validate_draft` and `preview_post`: what each network would refuse, and the text as it would go out.
5. `request_approval`, with the time it should go out.

## 5. Approve

The post shows **Waiting for approval**. Everyone who may approve it gets a notification. That includes you for your own key's request while your workspace allows approving your own requests; when it doesn't, only the other approvers are notified. Open the post, read it under **Approval** and select **Approve**. Approving asks for your password again when you signed in more than 12 hours ago.

- **Your approval covers exactly that text, those channels and that time.** If the agent changes any of them afterwards, it has to ask again.
- **Working alone:** you can approve your own agent's posts only while your workspace allows approving your own requests. A new single-person workspace does.

## 6. Schedule and check

The agent can't see your click directly. It reads the post again with `get_publish_status`, where `approval.state` turns from `open` to `approved` or `rejected`.

1. `schedule_approved_post`: refused with `approval_required` until you approved, unless a standing approval covers the post ([ADR-0084](../adr/0084-standing-approval-for-an-api-key.md)):
   - **It covers** a post the key wrote itself and no other key has edited, when every channel of the post has a standing approval for that key, the time is inside its window and the day is under its cap. The agent then schedules without `request_approval`.
   - **It never covers** publishing at once, repeating posts, or a post with an open approval request: that one gets `conflict` until the request is closed.
   - **It ends** when it is revoked, or when the key is revoked or expires.
   - **It stops covering** while the person who granted it may not approve, or while the approval policy asks for more than one approval. A standing approval you granted on your own key also stops covering while your workspace doesn't allow approving your own requests.
   - **A scheduled post loses it** when it is revoked or the key is, when these checks fail at publish time, or when someone else moves the post. The destination goes back to draft (`approval_voided` in `get_publish_status`), and the agent schedules it again or asks for approval. If part of that destination (the first item of a thread, say) may already be out, it goes to blocked (`policy_denied`) instead; don't schedule it again.
   - **TikTok is never covered** ([ADR-0087](../adr/0087-tiktok-posts-need-a-persons-consent.md)). The agent may draft a TikTok post and ask for approval as usual, but it can't choose privacy, comments, duet, stitch or disclosure: the person who approves chooses them in Kronaut. Once approved, the agent schedules it with `schedule_approved_post`. Until then the destination stays a draft.
2. `get_publish_status`: each destination's state and, once published, its link.
3. `get_post_metrics`: the numbers, once the network has them.

`cancel_scheduled_post` takes a scheduled post back.

## What goes through the API only

The MCP tools cover the main path. An agent that can make HTTP requests reaches the rest with the same key, as described in the OpenAPI document (`packages/contract/openapi.json`):

- uploading an image or a video file it holds itself, without a public link
- tags
- the history of a post's approval requests

## When something fails

| What the agent gets | What it means |
|---|---|
| `approval_required` | No standing approval covers the post, and nobody approved this version yet or it was edited since. When `approval.state` is still `approved`, an edit came after the approval: ask again with `request_approval`. |
| `forbidden` with `scope_missing` in its details, or a tool is not listed | The key lacks that permission. Create a new key; a key's permissions can't be changed. |
| `rate_limited` | Too many requests for this key, or too many refused keys from the same address. The answer says how long to wait. |
| `idempotency_key_required` | The agent left out the `idempotencyKey` a writing tool needs. Sending the same one again repeats nothing. |
| `403` on every request | The key lacks See posts, its owner left the workspace, the address is wrong, or Cloudflare refused the service token. |
