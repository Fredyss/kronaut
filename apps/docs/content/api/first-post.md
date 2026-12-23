# Create and schedule a post

From a text to a published post in five requests.

Set these once. The key needs **See posts**, **See channels**, **Create and edit drafts**, **Submit posts for approval** and **Schedule posts**.

```sh
export KRONAUT_URL=https://kronaut.example.com
export WORKSPACE=ws_…
export KRONAUT_API_KEY=kro_…
```

## 1. Find a channel

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/channels" \
  -H "Authorization: Bearer $KRONAUT_API_KEY"
```

Take the `id` of a channel (`acct_…`) and the `id` of one of its `postTypes`, such as `post`. Each post type lists its limits.

## 2. Create a draft

The text is a small document: one paragraph for each line.

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/posts" \
  -H "Authorization: Bearer $KRONAUT_API_KEY" \
  -H "Idempotency-Key: opening-hours-draft-1" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{
      "doc": {
        "type": "doc",
        "content": [{
          "type": "paragraph",
          "content": [{ "type": "text", "text": "New opening hours from Monday: 8 to 18." }]
        }]
      }
    }],
    "destinations": [{ "accountId": "acct_…", "publishType": "post" }]
  }'
```

The answer is the post. Keep its `id` and `version`.

**With an image:** [import it from a link](/api/media#import-media-from-a-link) or [upload it](/api/media#upload-an-image) first, then add `"media": [{ "mediaId": "media_…" }]` next to `doc`.

**A thread:** add more items with `"role": "thread"`.

## 3. Check it

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/posts/post_…/preflight" \
  -H "Authorization: Bearer $KRONAUT_API_KEY"
```

An empty `issues` list means every network would take the post.

## 4. Ask for an approval

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/posts/post_…/approval-requests" \
  -H "Authorization: Bearer $KRONAUT_API_KEY" \
  -H "Idempotency-Key: opening-hours-ask-1" \
  -H "Content-Type: application/json" \
  -d '{
    "expectedVersion": 1,
    "schedule": { "scheduleLocal": "2027-01-15T09:00", "scheduleTz": "Europe/Bratislava" }
  }'
```

A person now approves it in Kronaut. Ask for the state with `GET …/posts/post_…/approval-requests`, or let a [webhook](/api/webhooks) tell you: `post.approved`.

## 5. Schedule it

Use the same time as in the request, and the post's current `version`:

```sh
curl -sS "$KRONAUT_URL/v1/workspaces/$WORKSPACE/posts/post_…/schedule" \
  -H "Authorization: Bearer $KRONAUT_API_KEY" \
  -H "Idempotency-Key: opening-hours-schedule-1" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "instant",
    "expectedVersion": 2,
    "scheduleLocal": "2027-01-15T09:00",
    "scheduleTz": "Europe/Bratislava"
  }'
```

`"mode": "asap"` sends it right away and `"mode": "queue"` takes the next free slot of each channel's queue. Both also need an approval that fits.

## See what happened

`GET …/posts/post_…` returns each destination with its `state`. A published one has the link to the post on the network. When something needs a person, it is also in [`GET …/needs-action`](/api/destinations#list-destinations-that-need-action).
