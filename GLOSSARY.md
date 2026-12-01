# Glossary

**Post:** one piece of content a workspace member or agent writes once and publishes to one or more channels. It moves from draft through approval to scheduled and published.

**Destination:** one post on one channel. A post has a destination for each channel it goes to; each destination is scheduled, published, failed or canceled on its own.

**Campaign:** in agent tools, one post with its destinations across channels. Not a series of posts.

**Channel:** one connected account, page or board on a social network that posts are published to.

**Brand:** a group of channels for one client or product, which can have its own approval policy.

**Saved text:** a signature or template a member writes once and reuses, optionally added automatically to posts on chosen channels.

**Network app:** the app an owner creates in a social network's developer console so Kronaut can connect channels on that network. Avoid in user-facing text: developer app, provider app (the code and ADR-0073 say provider app).

**Server app:** a network app registered once for the whole Kronaut server; every workspace connects channels through it. Avoid in user-facing text: instance app (ADR-0073 and the code's term).

**Own app:** a network app one workspace registers for itself, used instead of the server app for that workspace's channels.

**Approval:** a person's decision that a post may be scheduled as it is. Only people approve; an API key or agent never does.

**Scheduling permission:** whether a destination may be scheduled, or published when its time comes: the actor's rights, the approval policy, and an approval that covers this content and time. Only a person's approval or an exempt policy grants it; an API key never counts as exempt. The code is in `policy/approval-policy/scheduling-permission/`.

**API key:** a credential a person creates for a program, holding a subset of that person's rights in one workspace.
