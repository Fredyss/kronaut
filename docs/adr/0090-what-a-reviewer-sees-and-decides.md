# ADR-0090: What a reviewer sees and decides

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Content & approval
- **Extends:** [ADR-0016](0016-client-review-links.md) (client review links), [ADR-0028](0028-roles-and-the-approval-flag.md) (who may approve)
- **Enforced by:** nothing yet. `REV-01` to `REV-08` of the [security test catalogue](../reference/security-tests.md) are written when review links are built.

## Decision

A review link lets a person outside the workspace read a fixed set of posts, comment on them and, if the link allows it, decide their approval requests. It never lets anyone do more than the member who made it could do.

**Who makes a link:**
- A member in a session, never an API key, an MCP tool or an agent (`review_links:create` stays never grantable).
- A comment-only link needs `review_links:create` and access to every post in the set.
- A deciding link (`can_decide`) also needs the approval flag (`can_approve`) and step-up, like an approval. An editor who can't approve can't hand approval to someone else.
- The invitee's email must not belong to a member of the workspace. It is stored and compared with the same normalization as members' emails, and the one-vote rule uses it too. Members decide in the app.
- Reviewer approvals count only where the approval policy allows them (`allow_reviewer_links`, off by default). A post's combined policy allows them only if every source does.
- A deciding link needs working mail, since the code goes by email. Without mail, only comment-only links can be made.

**What the token is:** it is shown once when the link is made, like an API key, and Kronaut emails it to the invitee when mail works. Only its hash is stored.

**Who the reviewer is:** one link has one invitee. The reviewer is the `reviewer` principal, not a member, and has no password or account.
- Opening the link exchanges the token for a `__Host-` cookie (ADR-0016).
- Deciding needs a 6-digit code sent to the invitee's email. A correct code verifies that cookie session for 12 hours, the same window as a member's step-up. So a reviewer enters one code to go through a whole batch, not one code per post.
- Each decision stores when the code was verified and is refused once that is older than 12 hours.
- Five wrong codes lock the link (ADR-0016).

**What a reviewer sees:** only the posts in the link's set, each as it stands now.
- For each destination: the channel's name and network, the text, the media, the first comment and the scheduled wall time with its time zone.
- The open approval request of each post and the comments on it.
- Never other posts, members' emails, channel credentials, analytics, settings, or the comments of other links' reviewers.
- Media come through short-lived URLs bound to the link.

**What a reviewer does:**
- Comments when the link allows it (`can_comment`). A comment shows the invitee's name and whether its session was verified by code.
- Approves, rejects or asks for changes on an open approval request, when the link allows it and every destination of the request is in the set. The decision is bound to the content hashes and schedule shown, the same as a member's.
- It counts towards the policy's count as the link creator's vote. One email address is one vote, however many links it has (`ux_decision_reviewer`), and one member is one vote: their own approval and the approvals through all the links they made count once together. Two client sign-offs on a two-approval policy take links from two members.
- It can approve content an agent wrote: the reviewer is a person whose email was checked.
- Each decision checks again, live: the link is unrevoked and unexpired, its creator is still a member with `can_approve` who reaches every destination, the policy still allows reviewer approvals, and the invitee's email still isn't a member's. A failed check refuses the decision; the link can still be read and commented on. An approval already given counts only while the same checks, except expiry, still hold when the request closes: the link's end date limits when a reviewer may decide, not how long a decision lasts. The database guard backs these checks when it counts approvals.
- It can't approve a request that holds a destination needing consent, such as TikTok (ADR-0087). The page says why.
- It never edits content or the schedule, never publishes and never grants a standing approval.

**Self-approval:** a reviewer's approval counts as the link creator's for the self-approval rule. Where the creator is the requester, or the sponsor of the key that requested it (ADR-0077), it counts only where the policy allows self-approval. A member can't approve their own post by sending a link to a second address, nor count twice towards the policy by deciding in the app and through a link. The database guard changes to match: it counts approved votes by distinct member, a reviewer's under its link's creator, and counts a reviewer approval only while both the live policy and the request's snapshot allow reviewer approvals, for every source. Today it counts every reviewer approval as a vote of its own.

**The set never grows** (ADR-0016). An edit to a post in the set shows the new version; the hash change voids an approval already given, as for members. A deleted post, soft or hard, leaves the set.

**Ending a link:** at most 90 days. Revoking it ends its cookie sessions at once, refuses any later decision, and stops its approvals on open requests from counting.

**What others learn:** the requester and the link's creator are notified of each decision and comment. Every link made, revoked, opened, verified, decided on or commented through is audited with the reviewer as the actor. API keys read a reviewer's comments with the name and never the email, so an agent can act on a client's feedback.

**The schema:** reviewer sessions, a comment's verified mark, a link's language and the normalized invitee email (kept beside the address as typed, with the one-vote index moved onto it) need new columns, an index or a table. They come as expand migrations when review links are built.

**The page:** its own route family with `auth: 'reviewer'`, no member cookie, a strict CSP with no inline script, `noindex`, and no third-party assets. It is in English, Slovak and Czech; the creator picks the default and the reviewer can switch.

## Why

Approval by people outside the workspace is what an agency needs to work with clients, and they won't make an account for it. The link must keep the two rules that make approval worth anything: only a person approves, and a forwarded link or a second address can't stand in for that person.

## Rejected

- **Approving with one click from the email, with no code:** a forwarded email decides. ADR-0016 already rejected it and its revisit trigger stays.
- **A code for each decision:** a client checking twenty posts enters twenty codes. One code per 12-hour session keeps the proof the same strength as a member's step-up.
- **Letting the reviewer edit the text:** content by someone who is neither a member nor a key breaks authorship and the audit (ADR-0012). The reviewer asks for changes in a comment.
- **Letting an agent make links:** the agent would pick its own approver.
- **Letting any editor make a deciding link:** it would give approval to someone outside through a member who can't approve.
- **Checking the creator only when the link is made:** a creator who loses `can_approve` or leaves would keep approving through the link.
- **Counting each reviewer as a vote of their own:** one member who can approve meets a two-approval policy alone, through links to addresses they control. The member who made the link vouches for its invitee, so their links share that member's vote.
- **Only the `client` role:** it needs an account and a password. The role stays for clients who work in the app over time.

## Revisit when

- Clients drop off at the code step often enough to measure. The answer is ADR-0016's trigger: an unverified approval marked as weaker evidence, never a quiet removal of the code.
- A client needs to approve posts that need consent, such as TikTok.
