# Use the API

Everything an agent or a script can do in Kronaut, over plain HTTPS and JSON.

## Address and key

Every route sits under your own server and one workspace:

```text
https://kronaut.example.com/v1/workspaces/ws_…
```

[Create an API key](/agents/connect#2-create-an-api-key) with the permissions your program needs, and send it with every request:

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/channels" \
  -H "Authorization: Bearer $KRONAUT_API_KEY"
```

The workspace id is part of the address shown on **Settings → API keys**. If Cloudflare Access protects your server, add the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret`.

Approving posts, connecting channels and changing settings need a signed-in person. A key gets `401` on those routes.

## Write safely

- **`Idempotency-Key`:** routes that write need this header, with 8 to 128 letters, digits, `-` or `_`. Use a new value for each action. When you repeat a request with the same value within 24 hours (7 days through MCP), you get the first answer again and nothing happens twice. The same value with a different request gets `409 idempotency_key_reused`.
- **`expectedVersion`:** routes that change a post want the `version` you last read. If someone changed the post since, you get `409 version_conflict`: read it again and decide again.

## Ids and times

- Ids are text with a prefix, such as `post_…`, `dest_…`, `acct_…` for a channel and `media_…`.
- A planned time is a local time with a time zone: `"scheduleLocal": "2027-01-15T09:00"` with `"scheduleTz": "Europe/Bratislava"`.
- Times in answers are in UTC, such as `2027-01-15T08:00:00Z`.

## Lists

A list that comes in pages takes `limit` and answers with `nextCursor`. Pass it as `cursor` to get the next page; `null` means there is none.

## Limits

A key can make 300 requests a minute unless you set another number for it. Past that you get `429 rate_limited` with a `Retry-After` header in seconds.

## Errors

An error has a code for your program and a message for people:

```json
{
  "error": {
    "code": "preflight_failed",
    "message": "…",
    "requestId": "…",
    "details": [{ "path": "destinations.0", "code": "text_too_long" }]
  }
}
```

| Status | Codes | What it means |
|---|---|---|
| 400 | `invalid_request` | The request isn't valid. `details` names the field. |
| 401 | `unauthenticated` | The key is missing, wrong, expired or revoked, or the route is for people only. |
| 403 | `forbidden`, `approval_required` | The key may not do this, or the post needs an approval first. |
| 404 | `not_found` | It doesn't exist or the key can't reach it. |
| 405 | `invalid_request` | The address exists, but not with this method. |
| 409 | `conflict`, `version_conflict`, `not_editable`, `destination_live`, … | It isn't possible in the current state. Read it again. |
| 413, 415 | `payload_too_large`, `unsupported_media_type` | The file or the body is too large or of the wrong kind. |
| 422 | `unprocessable`, `preflight_failed` | The request is well formed but can't be done. `details` says why. |
| 428 | `idempotency_key_required` | The `Idempotency-Key` header is missing. |
| 429 | `rate_limited` | Too many requests. |
| 500, 503 | `internal`, `unavailable` | Something failed on the server. Try again with the same `Idempotency-Key`. |

New codes can be added, so treat an unknown one by its status.

## Next

- [Create and schedule a post, step by step](/api/first-post)
- [Get told when something happens](/api/webhooks)
- The whole description for tools that read OpenAPI: [`openapi.json`](https://github.com/Fredyss/kronaut/blob/main/packages/contract/openapi.json)
