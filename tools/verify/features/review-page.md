# Review page

## Sub-features

- Opening a review link: the token in the URL fragment becomes the reviewer cookie and leaves the address bar.
- The link's posts as they stand: per destination the channel, network, text, first comment, a part's delay and media, and the scheduled wall time with its zone.
- On a deciding link: the email-code step, then Approve, Reject or Ask for changes, with a note when the approval policy keeps reviewers out, when the link's creator asked for the approval or already approved, and when the approval covers settings the page doesn't show.
- What an open request binds: the scheduled time and how far it may move, and the text with the channel's signature.
- Comments on a link that allows them, and the language switch.
- Erasing the reviewer, as an owner or admin: what goes and stays, and the link afterwards.

## How a user gets there

- The invite email links to `/review#<token>`. A member makes the link through `POST /v1/workspaces/<id>/review-links` or with **Share for review** in the calendar.

## Driving it

- Creates a draft with a delayed reply and a comment-only link for it through the API with the owner's session, then opens `/review#<token>` and sees the post and the delay.
- Sends a comment and sees it listed.
- Switches the page to Slovak.
- Opens the post page as the owner and sees the same delay.
- Erases the reviewer under **Settings › Review links** and sees the link without a name.

## Gotchas

- The verify instance sends no mail, so the drive can't make a deciding link: deciding needs working mail and an emailed code. The page test in `apps/web/src/views/review/` covers the code step and the decision.
- A link's token is shown once, in the create response; the drive keeps it per run.
- The review page shares the browser with the owner's session; it never reads it. Erasing needs a password confirmed within 10 minutes: on an instance launched earlier the drive stops at the password dialog.
