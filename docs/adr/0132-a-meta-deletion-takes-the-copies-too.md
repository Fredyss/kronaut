# ADR-0132: A deletion request through Meta takes the copies too

- **Status:** Accepted
- **Date:** 2026-12-31
- **Deciders:** Frederik Schlentc
- **Area:** Providers, security
- **Amends:** [ADR-0057](0057-meta-data-deletion-and-deauthorize-callbacks.md) (what a deletion removes besides the profile and the tokens, and what the status page says to a person who asks again), [ADR-0060](0060-provider-data-retention.md) (its purge also clears the channel's name on the posts)
- **Enforced by:** `apps/server/src/actors/meta/deleted-data.db.test.ts`, `apps/server/src/actors/meta/asked-twice.db.test.ts` (asking again)

## Decision

When a person asks Meta to have their data deleted, Kronaut removes from every matching channel, besides what ADR-0057 already removes:

- the copy of the channel's name on its posts;
- the follower counts and the numbers of its posts;
- the links to its posts, which on Threads hold the username;
- the kind of the account, which on Instagram says whether it is a business or a creator.

**What stays:** the posts with their texts, images, videos and schedule, because the customer wrote them in Kronaut. So do Meta's id of the account and of each post, and the audit log, which holds ids and no names. The status page that Meta gives the person names the posts and the ids, with the reason.

**Asking again:** a request that finds nothing left to delete, because the same person asked before, shows what the last request before it deleted, and what stays. ADR-0057 would have said that no channel was found. It works as long as the row of that earlier request is kept, which is 180 days.

**When:** all of it goes in the one step that disconnects the channel, so a channel that is connected again finds nothing of what was there before. A post that is on its way at that moment still finishes, because it can't be called back, and may bring its link along. The daily retention run removes what arrives late, and also cleans channels whose request was handled before this decision.

A channel that is connected again keeps what it collects from then on. What was deleted doesn't come back.

YouTube, Pinterest and X keep the rule of ADR-0060: their links stay. The name on the posts goes there too, because that ADR deletes the channel's name and the copy was overlooked. So does the kind of the account, which belongs to the profile.

## Why

Meta requires an app to delete the data it holds from Meta about the person ([data deletion callback](https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback/)), and counts usernames and derived data as such data ([Platform Terms](https://developers.facebook.com/terms/), both read on 2026-12-31 through stored copies). ADR-0057 kept them with the post history. Meta's App Review looks at this, and deleted data can't be restored.

## Rejected

- **Delete the posts too.** The customer wrote them, and the person who asks may be only one member of the team.
- **Keep the copies, as before.** It leaves names and numbers that Meta's terms want gone.
- **Delete Meta's ids too.** The account's id finds the channel again when it is connected once more. The post's id proves that a post went out, and the database refuses a published post without its record. An id alone shows no name.

## Known limits

- When the channel is connected again within a day, before the daily run, what was being written at the moment of the request stays: the link of a post on its way, the name on a draft being saved, or numbers just read. So do the copies of a channel that was deleted and connected again before this decision.
- A stored answer to a repeated request can hold a link for 24 hours, 7 days for an agent.
- An event for the customer's own webhook can hold a post's link until events expire after 30 days. What was already delivered, or exported and downloaded, is with the customer.
- Backups hold the data until they expire.

## Revisit when

- Meta asks for the ids to be deleted as well.
