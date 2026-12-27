# Approve posts

Decide who has to say yes before a post goes out, and what a yes covers.

![The approval page with waiting posts and a preview](/img/approval.webp)

## Turn approvals on

Open **Settings → Approvals**. Owners and admins can change the rules:

- **Posts need approval:** nothing is scheduled without one.
- **Approvals needed:** how many people have to say yes, from 1 to 5.
- **Requesters can approve their own posts:** useful when you work alone.
- **Clients can approve through a review link:** someone outside the workspace can approve or reject the posts you [share for review](/guides/review-links). Off at first.
- **Allowed shift after approval:** how many minutes an approved post may move without asking again.

Posts by an agent or an API key need an approval even when this is off.

### Rules for one brand

Under **Brand overrides** on the same page, a brand can have its own rules in place of the workspace's. A post that goes to channels of several brands follows the strictest of them.

## Ask for an approval

In the composer, pick the time and select **Request approval**. You can leave a note. Everyone who may approve gets a notification, and an email when the server can send one.

## Decide

When posts wait for you, **Needs action** says how many. Select **Review** to go through them one after another, or open a waiting post from the **Calendar**. For each one, choose:

- **Approve:** the post may go out as it is.
- **Ask for changes** or **Reject:** the request is closed and the post stays a draft.

Kronaut asks for your password again when you last signed in more than 12 hours ago.

What happens after **Approve** depends on where the post came from:

- **A post a person wrote** isn't scheduled yet. Select **Schedule as approved** on it, or **Schedule** when nobody asked for a time.
- **A post by an agent** is scheduled by the agent, once it sees your approval. You can do it yourself too.
- **A post from a series, from the evergreen refill or from a feed that adds to the queue** is scheduled by Kronaut soon after you approve it, without another click.

### Read the warnings

Above the buttons, Kronaut lists things that are easy to miss: characters you can't see, text written backwards, and every website the post links to. The warnings only inform you. They don't stop an approval.

## What an approval covers

It covers the exact text, media, settings, channels and time you saw. If any of them changes, the approval stops counting and the post needs a new one.

## Who can approve

The right to approve is given to a person separately, on top of their [role](/guides/roles). Whoever set up the workspace has it. The app can't add more members yet, so keep **Approvals needed** at 1 while you are the only one who can approve. A client without an account can read and comment through a [review link](/guides/review-links), and approve too when an owner or admin allows it.
