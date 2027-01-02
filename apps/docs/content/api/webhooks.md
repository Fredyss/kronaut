# Webhooks

Let Kronaut call your server when a post is published, approved or needs someone.

## Add an endpoint

Owners and admins open **Settings → Webhooks**, select **Add endpoint**, enter an `https` address on the standard port and tick the events. A workspace can have up to 20 endpoints. The address must be public: a laptop or a server on a private network can't receive webhooks.

Copy the **signing secret** (`whsec_…`) when it is shown. You won't see it again. **Send test** sends a `webhook.test` event within a minute.

After the server is restored from a backup, nothing is sent to an endpoint until an owner or admin confirms it under **Settings → Webhooks**. The events wait and go out once it is confirmed and publishing runs again, except those older than 30 days. An endpoint that is off records no events, as always.

## Events

| Event | When |
|---|---|
| `destination.published` | A post is live on one channel. |
| `destination.failed` | It couldn't be published on one channel. |
| `destination.unconfirmed` | It isn't known whether it went out. |
| `destination.blocked` | Kronaut stopped it before sending. If the main post was already live, only the rest was stopped. |
| `destination.awaiting_manual` | Someone has to post it by hand. |
| `post.completed` | Every channel of a post has finished. |
| `post.approval_requested` | Someone asked for an approval. |
| `post.approved`, `post.rejected` | The request was decided. |
| `channel.needs_reauth` | A channel has to be connected again. |
| `channel.expiring` | A channel's access ends soon. |
| `channel.reconnected` | The channel works again. |
| `provider_app.misconfigured` | A network refused the app's credentials. |

## What you receive

A `POST` with JSON. `data` holds ids, states and codes, never the text of a post.

```json
{
  "id": "…",
  "type": "destination.published",
  "created_at": "2027-01-15T08:00:03.120000Z",
  "api_version": "2026-10-01",
  "workspace_id": "…",
  "data": {
    "destination_id": "…",
    "post_id": "…",
    "provider": "bluesky",
    "state": "published",
    "remote_url": "https://bsky.app/profile/…"
  }
}
```

The ids in a webhook are plain UUIDs, while the API uses ids with a prefix, such as `post_…`. This turns one into the other:

```js
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';

export function apiId(prefix, uuid) {
  let rest = BigInt(`0x${uuid.replaceAll('-', '')}`);
  let id = '';
  for (let i = 0; i < 26; i++) {
    id = ALPHABET[Number(rest & 31n)] + id;
    rest >>= 5n;
  }
  return `${prefix}_${id}`;
}
```

`apiId('post', data.post_id)` gives the post, `apiId('dest', data.destination_id)` the destination and `apiId('acct', data.social_account_id)` the channel.

## Check the signature

Anyone could send a request to your address, so check that it came from Kronaut. The signature follows [Standard Webhooks](https://www.standardwebhooks.com/), and its libraries work with it. By hand, in Node:

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

export function isFromKronaut(headers, rawBody, secret) {
  const id = headers['webhook-id'];
  const time = headers['webhook-timestamp'];
  const signatures = headers['webhook-signature'];
  if (!id || !time || !signatures) return false;
  if (Math.abs(Date.now() / 1000 - Number(time)) > 300) return false;
  const key = Buffer.from(secret.replace('whsec_', ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${time}.${rawBody}`).digest();
  return signatures.split(' ').some((part) => {
    const given = Buffer.from(part.replace('v1,', ''), 'base64');
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}
```

Use the body exactly as it arrived, before you parse it.

**Rotate secret** gives you a new one. For 24 hours each delivery carries both signatures, so you can switch without losing any. Rotating again in that time ends the older secret at once, so switch your server first.

Changing the endpoint's URL also gives you a new secret, but without that overlap: the old one stops at once. Put the new secret on your server right after you save.

## Answer quickly

Answer with any `2xx` status within 15 seconds and do the work afterwards. Redirects aren't followed.

- **Retries:** after 1 minute, 5 minutes, 30 minutes, 2 hours, 5 hours and twice after 10 hours. Then the delivery is given up.
- **The same event can come twice.** Remember each `webhook-id` and skip those you have seen.
- **An endpoint that fails for 5 days** is turned off. Fix it and turn it on again on the same page.

**Deliveries** on the settings page lists what was sent and what your server answered.
