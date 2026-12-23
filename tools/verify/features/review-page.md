# Review page

## Sub-features

- Opening a review link: the token in the URL fragment becomes the reviewer cookie and leaves the address bar.
- The link's posts as they stand: per destination the channel, network, text, first comment, a part's delay and media, and the scheduled wall time with its zone.
- On a deciding link: the email-code step, then Approve, Reject or Ask for changes, with the note when the link's creator already approved.
- Comments on a link that allows them, and the language switch.

## How a user gets there

- The invite email links to `/review#<token>`. A member makes the link through `POST /v1/workspaces/<id>/review-links`; the member screen for it comes later.

## Driving it

- Creates a draft with a delayed reply and a comment-only link for it through the API with the owner's session, then opens `/review#<token>` and sees the post and the delay.
- Sends a comment and sees it listed.
- Switches the page to Slovak.
- Opens the post page as the owner and sees the same delay.

## Gotchas

- The verify instance sends no mail, so the drive can't make a deciding link: deciding needs working mail and an emailed code. The page test in `apps/web/src/views/review/` covers the code step and the decision.
- A link's token is shown once, in the create response; the drive keeps it per run.
- The page shares the browser with the owner's session; it never reads it.
