# Fix an agent that doesn't work

What the common answers mean and what to do about each.

| The agent gets | Why | What to do |
|---|---|---|
| `401` | The key is wrong, expired or revoked. | Create a new key and put it in the app. |
| `403` on every request | The key lacks **See posts**, the person who made it left the workspace, or the address isn't the public one. | Check the address on **Settings → API keys**. If it's right, create a key with **See posts**. |
| `403` with `grant_paused` | The server was restored from a backup, and nobody has confirmed this key or agent since. | An owner or admin opens **Settings → API keys** and selects **Confirm**. |
| `403` or a login page behind Cloudflare | Cloudflare refused the request before Kronaut saw it. | Check the service token and its policy in [Cloudflare](/self-hosting/cloudflare#machine-access-scripts-and-mcp-clients). |
| A tool is missing, or `forbidden` with `scope_missing` | The key lacks that permission. | Create a new key. The permissions of a key can't be changed. |
| `approval_required` | Nobody approved this version, or the post changed after the approval. | Ask again with `request_approval`. |
| `conflict` or `version_conflict` | The post changed in the meantime, or an approval request is open. | Read the post again and repeat with its new version. |
| `preflight_failed` | A network wouldn't take the post. | Read `details`: it names the channel and the problem. |
| `idempotency_key_required` | A writing tool was called without an `idempotencyKey`. | Send one. Sending the same one again repeats nothing. |
| `rate_limited` | Too many requests for this key. | Wait as long as the answer says. The default is 300 a minute. |

## Check the connection yourself

This lists the tools your key may use:

```sh
curl -sS https://kronaut.example.com/v1/workspaces/ws_…/mcp \
  -H "Authorization: Bearer $KRONAUT_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Behind Cloudflare Access, add the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret`.
