# Audience comments

## Sub-features

- What people wrote under the workspace's live posts, newest first, with the comment it stands under and the answers the channel gave on the network.
- Marking a comment done, and removing it from Kronaut.
- "Check now", when each channel was read last, and a notice for a channel that has to be connected again.
- The same comments on the page of their post, under "Comments on Instagram".

## How a user gets there

- **Comments** in the main navigation (`/comments`), for every role but client. A count shows how many are new.
- A live post's page, below its details.

## Driving it

- Opens Comments from the navigation and sees the page for a workspace without a channel whose comments Kronaut reads.
- Follows its button to the channels.

## Gotchas

- The seed has a Bluesky channel only and nothing is ever published here, so the drive proves the way in and the empty page. To see comments, insert an Instagram channel with `capabilities` `{"comments": true}`, a published destination, and `audience_reads` and `audience_comments` rows into the test Postgres.
- A comment is one of the channel's own when `own` is true; it shows as an answer below the comment it names in `parent_id`.
