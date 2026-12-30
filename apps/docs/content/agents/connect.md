# Connect your AI agent

Give Claude, ChatGPT, Cursor, Codex or another MCP client its own access, and take it back whenever you like.

An agent reads your channels and brands, writes drafts, adds media, asks for approval, schedules approved posts and reads the results. It never approves, connects a channel or changes a setting.

## 1. Choose how it signs in

| App | How it connects |
|---|---|
| Claude (web, desktop, mobile), ChatGPT, Gemini, Grok | signs in through your browser, without a key |
| Claude Code, Cursor, Codex, Hermes Agent, Claude Desktop, xAI API | with an API key |

For an app that signs in, skip to [step 3](#3-add-kronaut-to-your-app).

## 2. Create an API key

Open **Settings → API keys** and select **Create API key**. Owners and admins can do this.

Name it after the agent and tick what it may do. For the whole job, from a draft to the results, tick these:

| Permission | The agent can then |
|---|---|
| See posts | connect at all, check and preview drafts, read the state |
| See channels, See brands, See groups | find where it can post |
| Create and edit drafts | write and change drafts |
| Upload media, See media | add an image or a video from a link, make an image in a brand's style |
| Submit posts for approval | ask you to approve |
| Schedule posts | schedule what you approved |
| Cancel scheduled posts | take a scheduled post back |
| See analytics | read the numbers, and which posts did best |

An agent sees only the tools its key allows. Under **Access**, you can limit the key to some brands and channels. You can also set a last day and a number of requests a minute. After the last day, posts the key had scheduled are blocked too.

The key starts with `kro_` and is shown once. Put it in the app's configuration or a secret store, never in a chat.

## 3. Add Kronaut to your app

**Settings → API keys → Connect an agent** shows your workspace's address and a ready configuration for each app. The address looks like this:

```text
https://kronaut.example.com/v1/workspaces/ws_…/mcp
```

Use the public address of your Kronaut. A local address or `localhost` is refused.

### Claude

Under **Connect an agent**, choose **Claude app** and select **Add to Claude**. Claude opens with the name and the address filled in; check them and add the connector. If Claude asks how to sign in, choose **OAuth** or **Sign in now**, whichever it shows.

If the window doesn't open, go to claude.ai/customize/connectors, select **Add**, then **Add custom connector**, and paste the address.

On a Team or Enterprise plan, an owner adds the connector with this address under **Organization settings → Connectors**. Members don't use the button: they find Kronaut among their connectors in Claude and select **Connect**.

If Cloudflare Access protects your Kronaut, Claude can sign in only after [the operator opens the sign-in paths](/self-hosting/cloudflare#chat-apps-oauth-sign-in).

### ChatGPT

On chatgpt.com/plugins, select **+**, then **Add custom MCP server**. Paste the address, choose OAuth and select **Create as a plugin**.

### Gemini

On gemini.google.com, open **Settings → Connected Apps**, select **Add a custom app** and paste the address. Google offers this only to personal accounts in the US, for people aged 18 or over.

### Grok

On grok.com/connectors, select **New Connector**, then **Custom**, and paste the address.

### Claude Code

```sh
claude mcp add --transport http kronaut https://kronaut.example.com/v1/workspaces/ws_…/mcp \
  --header "Authorization: Bearer <your API key>"
```

### Cursor and other JSON clients

Save this as `.cursor/mcp.json` in your project, or as `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "kronaut": {
      "url": "https://kronaut.example.com/v1/workspaces/ws_…/mcp",
      "headers": {
        "Authorization": "Bearer <your API key>"
      }
    }
  }
}
```

### Codex

Add this to `~/.codex/config.toml` and set `KRONAUT_API_KEY` in the shell that starts Codex:

```toml
[mcp_servers.kronaut]
url = "https://kronaut.example.com/v1/workspaces/ws_…/mcp"
bearer_token_env_var = "KRONAUT_API_KEY"
```

The configurations for Claude Desktop, Hermes Agent and the xAI API are on the same settings page.

## 4. Allow the app

An app that signs in sends you to Kronaut. An owner or admin ticks what it may do and selects **Allow**. Check the name of the app and the address it returns you to before you do.

The app then shows under **Settings → API keys → Connected agents**. An app that signs in can't get a [standing approval](/agents/standing-approvals), so its posts always wait for a person.

## If Kronaut is behind Cloudflare Access

- **With a key:** the app also sends a Cloudflare service token in the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret`. [Create the token](/self-hosting/cloudflare#machine-access-scripts-and-mcp-clients), then tick **My server is behind Cloudflare Access** on the settings page to get the full configuration.
- **With sign-in:** the server's operator [opens the sign-in paths](/self-hosting/cloudflare#chat-apps-oauth-sign-in) first.

## Take access back

**Revoke** the key or the connected app on the same page. It stops with its next request. Posts it had scheduled stop too, even approved ones: those under a [standing approval](/agents/standing-approvals) go back to draft, the others show under **Needs action** as blocked at their time. If they should still go out, approve and schedule them yourself.

## Next

[See what the agent does, step by step](/agents/workflow), or [fix a connection that doesn't work](/agents/troubleshooting).
