# Glossary

**Post:** one piece of content a workspace member or agent writes once and publishes to one or more channels. It moves from draft through approval to scheduled and published.

**Destination:** one post on one channel. A post has a destination for each channel it goes to; each destination is scheduled, published, failed or canceled on its own.

**Part:** the main post, a reply or the first comment of one destination. Parts go out one after another. Avoid: item in user-facing text (the code's word).

**Live:** a destination whose main post is on the network, also while later parts are still to come. It is published once its last part is out.

**Delay:** how long a reply or the first comment waits after the part before it is live. It is approved with the text. Not a time on the clock, and not a post that runs late.

**Waiting part:** a part of a live destination that isn't out yet because its delay is still running. Cancel, or a lost right, stops it like a scheduled post; the live post stays.

**Comment:** a note on a post that members, agents and reviewers write to each other in Kronaut. It is never published. Not the first comment, which is a part, and not an audience comment.

**Audience comment:** a comment someone wrote on the network under a live post. Kronaut shows it for a few weeks at most and empties it when the network no longer shows it. Avoid: reply, which is a part of a post.

**Answer:** what a channel writes back to an audience comment. A person sends each one; an agent can only draft it. Avoid: reply.

**Campaign:** in agent tools, one post with its destinations across channels. Not a series of posts.

**Channel:** one connected account, page or board on a social network that posts are published to.

**Brand:** a group of channels for one client or product, which can have its own approval policy and its own style.

**Brand style:** how a brand looks and sounds: its logo, colours, fonts and tone, and the layouts it uses. A brand has at most one.

**Layout:** a ready arrangement of logo, texts and photo that Kronaut ships and fills with a brand's style. Avoid: template, which is a kind of saved text.

**Brand image:** an image Kronaut made from a layout and a brand's style. It never changes; another one is made instead.

**Saved text:** a signature or template a member writes once and reuses, optionally added automatically to posts on chosen channels.

**Network app:** the app an owner creates in a social network's developer console so Kronaut can connect channels on that network. Avoid in user-facing text: developer app, provider app (the code and ADR-0073 say provider app).

**Server app:** a network app registered once for the whole Kronaut server; every workspace connects channels through it. Avoid in user-facing text: instance app (ADR-0073 and the code's term).

**Own app:** a network app one workspace registers for itself, used instead of the server app for that workspace's channels.

**Approval:** a person's decision that a post may be scheduled as it is. Only people approve; an API key or agent never does.

**Standing approval:** a person's approval given ahead of time for one agent (an API key or a connected agent), one channel and a time window, with a daily cap. Posts that agent schedules there need no approval of each one; it doesn't look at the content, and only revoking it, ending the agent's key or connection, or a restore pause stops the agent.

**Scheduling permission:** whether a destination may be scheduled, or published when its time comes: the actor's rights, the approval policy, and an approval that covers this content and time. Only a person's approval, a standing approval for the agent, or an exempt policy grants it; an agent never counts as exempt. The code is in `policy/approval-policy/scheduling-permission/`.

**Restore pause:** the state of an API key, connected agent, standing approval or webhook that a restore brought back and that no owner or admin has confirmed yet. It does nothing until then; the events of a webhook wait. Not the same as paused publishing, which holds back every post on the server.

**API key:** a credential a person creates for a program, holding a subset of that person's rights in one workspace. Avoid in user-facing text: grant (the code, the `/grants` routes and ADR-0013 call it an access grant).

**Workspace:** the space one team works in, with its own channels, posts, members and settings. Nothing is shared between workspaces; an agency uses one workspace per client.

**Workspace export:** a copy of one workspace's data and media, made for an owner and kept for 3 days at most. Avoid: backup, which is a copy of the whole server.

**Original:** the full-quality photo or video file Kronaut publishes from, made from what a member uploaded. Avoid: master (the code's word).

**Cleared video:** a video whose original Kronaut deleted some days after everything that uses it was published. Its thumbnail, posts and links stay; publishing it again needs the video added again. Not a deleted one, which is gone from the media library too.

**Clearing:** deleting the originals of published videos some days after nothing needs them any more. It is off until an owner or admin turns it on for a workspace. Avoid: clean-up, which removes what was deleted from the media library 30 days before.

**Wait:** the days between the moment nothing needs a video any more and its clearing. It starts again in full whenever something needs the video in between. Not a delay, which belongs to a reply or the first comment.

**Damaged file:** a stored photo, video, thumbnail or logo that is missing, can't be read or isn't what was saved. Kronaut reads it again before it uses it, and never publishes it. Uploading the same photo or video again puts it back. A damaged logo isn't put back that way: a new one is uploaded in the brand's settings and takes its place. Not a cleared video, whose file Kronaut deleted on purpose.

**Kept video:** a video a person marked so that it is never cleared.

**Cover:** the picture people see on a network before they play a video, either a moment of the video or an image from the media library. It belongs to the video in one post. Avoid: thumbnail, which is the small picture Kronaut shows of a file. Some decisions also call the permission of a standing approval its cover; that has nothing to do with a picture, and code says video cover for this one.

**Cold storage:** a copy of published posts, with their files, texts and links, that the copy program saves on the customer's own disk. Avoid: backup, which is a copy of the whole server, and workspace export.

**Copy program:** the small program on a customer's computer that fetches published posts for cold storage.

**Media key:** the secret that opens the media files stored on the server. Without it they can't be read by anyone.

**Closed workspace:** a workspace whose deletion an owner or the server's operator has requested. Nobody gets in and nothing goes out from it; only an owner sees it, on their account page. Avoid: archived, deleted (it can still be opened again).

**Grace period:** the 7 days a closed workspace stays before it's deleted for good. An owner can undo the deletion until they end.

**Deletion receipt:** the lasting record that something was deleted for good: what kind of thing, its id, when it was asked for and done, and how many rows went. It holds no name.

**Deletion log:** a file on the server with one line per deletion requested, undone or finished, and per erased reviewer. It holds ids, never a name or address. After a restore it says what to delete again. Avoid: audit log, which goes with its workspace.

**Role:** what a member may do in a workspace: owner, admin, editor, contributor, viewer or client. The right to approve is given to a member separately, on top of the role.

**Review link:** a link a member sends to someone outside the workspace, such as a client, to read a fixed set of posts and comment on them. A deciding link also lets that person approve, after a code sent to their email. Revoking a link withdraws its approvals on open requests; a link that expires keeps them.

**Reviewer:** the person a review link was sent to. A reviewer has no account, never edits a post, and approves only when the link and the approval policy allow it.

**Erase:** remove what identifies a reviewer for good, while what they decided stays. A workspace is deleted, not erased.

**Step-up:** confirming who you are before approving, when your last sign-in is more than 12 hours old or used a recovery code. A passkey does it alone; otherwise it takes your password, with a code when an authenticator app is set up.

**Passkey:** a key on a person's device or in their password manager that signs them in to Kronaut after a fingerprint, a face or a PIN. Kronaut keeps only its public half. The one that signs off posts is a sign-off key, never just a passkey. Avoid: key alone, which is an API key.

**Second factor:** what a person proves besides, or instead of, their password: a passkey, a code from an authenticator app, or a recovery code.

**Recovery code:** one of ten codes, each good for one sign-in with the password when the passkey or the authenticator app is gone.

**Signing up:** a person makes their own account and workspace, with the address that Cloudflare Access proved. An account the operator made is not a sign-up. Avoid: registration, onboarding.

**Setup link:** a one-time link that lets an account without a second factor add its first one.

**Audit log:** the lasting record of what changed in a workspace and who changed it. An action that was refused isn't in it, and sign-ins are kept apart from it, with each person's account. What the operator changes for the whole server with a command is kept apart too.

**Freeze:** fixing a post's content as it is when it's scheduled or sent for approval. An approval covers exactly the frozen content, so changing it afterwards needs a new approval; a standing approval is the one exception.

**Agent:** a program outside Kronaut, usually an AI, that works in a workspace through an API key or its own sign-in, with at most the rights of the person who let it in.

**Agent-written content:** a post an agent wrote or changed, or that uses a brand image with an agent's words, also as a cover, and every copy of it. It always needs a person's approval, or a standing approval, before it's scheduled, even after a person rewrites it.

**Tag:** an internal label with a name and a color, for finding and grouping posts. Tags are never published and aren't hashtags.

**YouTube tag:** a keyword that is published with a video on YouTube and belongs to its network settings. It isn't a tag.

**Account group:** a saved set of channels for picking them together in the composer and filtering the calendar. A group never gives anyone access to its channels.

**Preset:** what an account group keeps for new posts: one saved text as the starter text, and network settings per channel. The composer fills it into a new post when the group is picked; it never changes a post that exists.

**Queue slot:** a weekly time on one channel's timetable, such as Monday 9:00 in that channel's time zone. "Add to queue" gives each destination the next free slot of its own channel.

**Series:** a post that repeats on a rule, such as every Monday, counted in local time. Each repeat is an ordinary post that is approved and published on its own; only the next one exists at a time.

**Evergreen:** a post marked for reuse. Kronaut copies it into free queue slots of its channels so the queue doesn't run dry, at most once in 30 days per channel.

**RSS feed:** a blog or news feed Kronaut watches. Each new item becomes a post on the feed's channels, either queued or left as a draft.

**Short link:** a shortened link Kronaut puts in place of a link in a post when it's sent, through the workspace's Dub or Kutt account, with UTM tags. It's turned on per channel; if shortening fails, the original link goes out.

**Webhook:** a signed message Kronaut sends to a URL a workspace sets up when a chosen event happens, such as a post being published or approved.

**Verifying:** a destination's state while Kronaut checks whether the network published a post after an unclear answer. Kronaut never sends it again on its own while it checks.

**Unconfirmed:** a destination whose post may or may not have gone out, after checking couldn't tell. Kronaut never sends it again on its own; a person checks the network, then marks it published or sends it again.

**Broker:** the separate piece of Kronaut that alone can use the stored secrets of workspaces and people. The rest of Kronaut asks it for a result and never gets a stored secret.

**Send record:** what the broker knows about each part it sent: that it is live, that it may be live, or that it isn't.

**Re-send:** sending a part again although it may already be live. Only a person can allow it, with "Send again" or by scheduling it anew, and each time allows one more send. Not a retry, which the same schedule makes by itself after a refusal or a check.
