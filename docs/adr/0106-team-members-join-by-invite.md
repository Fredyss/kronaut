# ADR-0106: Team members join by a mailed invite

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:**
  - [ADR-0028](0028-roles-and-the-approval-flag.md): who may give and take which role, and only an owner gives the right to approve.
  - [ADR-0056](0056-least-privilege-global-tables-third-revision.md): one more lookup function, from an invite link to its invite.
  - [ADR-0084](0084-standing-approval-for-an-api-key.md) and, once accepted, [ADR-0101](0101-standing-approval-for-a-sign-in-agent.md): removing a person ends their keys, connected agents and standing approvals at once, not at each post's claim. Losing only a right is still caught at the claim.
  - [ADR-0090](0090-what-a-reviewer-sees-and-decides.md): removing a person revokes the review links they made, reading and commenting included. A member who only loses a right keeps that ADR's rule.
  - [ADR-0098](0098-second-factor-sign-in.md): removing a member or taking a right from one needs recent authentication, so it isn't part of that ADR's exemption for taking access away. An invite link is a setup link for a new account that lives longer, and an invited person who must have a second factor sets it up before they join, without waiting for release 2.
- **Enforced by:** nothing yet. Planned: route tests that an API key, an agent and a restricted admin can't invite or change members, and that an admin can't give or touch owner, admin or approval rights; db tests that a link works once, only for its address and only while its inviter may still give those rights, that joining without a needed second factor fails, that a vote on an open request stops counting when its voter may no longer approve, that a removed person's keys, agents, standing approvals and review links end, that their posts, series, feeds and evergreen posts stop at the removal, that none of it comes back when they are added again, that an admin can't replace or take back an invite they couldn't give, and that a workspace never loses its last owner; TEN-04 to TEN-07 for the new function; the secret canary over the invite link.

## Decision

An owner or admin invites a person by email. The person opens the link, signs in or makes an account, and joins the workspace with the rights in the invite. It works the same on a self-hosted and a hosted instance.

**What an invite holds:** the address, the role, whether the person may approve, and what they reach: the whole workspace, or chosen brands and channels ([ADR-0014](0014-explicit-resource-scope.md)). An owner always reaches the whole workspace. The person sees all of it before they join.

**Who may do what**

| | Owner | Admin |
|---|---|---|
| Invite, change or remove editors, contributors, viewers and clients who can't approve | yes | yes |
| Invite, change or remove owners, admins and anyone who may approve; give or take the right to approve | yes | no |

- **In a session only,** never by an API key, an agent or an MCP tool (`members:manage` stays never grantable, [ADR-0027](0027-frozen-scope-vocabulary.md)). An admin restricted to some brands or channels manages nobody.
- **Every change to members needs recent authentication** (the 10 minutes of ADR-0098), removals and withdrawn rights included. Otherwise a stolen session could throw the owners out. Taking back an open invite doesn't need it, but only someone who may give everything the invite holds can do it.
- **Nobody raises their own rights,** except that an owner may give themselves the right to approve.
- **A workspace always has an owner.** The last one can't leave, be removed or get a lower role.

**The link**

- **It goes only to the invited address, by mail.** Kronaut never shows it to the person who invites, because they could then make the account themselves and hold two members' votes. Where mail isn't set up, only the operator's command line prints it.
- **It works for 72 hours** (a tuning value) **and is used up when the person joins.** Only its HMAC is stored. Inviting the same address again ends the older link, and needs the right to give everything the older invite holds too. So an admin can't replace an owner's invite for an approver.
- **It is checked again when the person joins.** It is dead if it was taken back, or if whoever sent it has left or may no longer give those rights.
- **Opening it changes nothing,** so a mail scanner can't use it up.

**Joining**

- **A new person** chooses a name and a password. The address comes from the invite and can't be changed there.
- **Someone who already has an account** signs in as always, second factor included. The link never signs them in and never touches their password or factors. An account with another address can't use it.
- **Whoever needs a second factor sets it up first:** owners, admins, editors and everyone who may approve. They become a member only once it is done. A new person does it right after choosing the password. If they stop halfway, the account exists but reaches nothing. They open the invite again, sign in with their password, and get a separate setup link by mail as any account without a second factor does (ADR-0098); then they join, while the invite is open.
- **The person who invites isn't told whether the address already has an account.**
- **Owners are told** when someone joins as owner or admin or with the right to approve, and when a member gets one of these later.

**Changing rights** works at once, for open sessions too, because rights are read on every request. A vote on an approval request that is still open counts only while the voter may approve and reaches the post's channels, as a reviewer's vote already does ([ADR-0090](0090-what-a-reviewer-sees-and-decides.md)). A finished approval stands.

**Removing someone**

- **Their access ends at once.** Their account stays, with its other workspaces. What they wrote, approved and did stays under their name.
- **What acts in their name ends for good:** the API keys and agents they sponsor, the standing approvals they gave and the review links they made are revoked. Adding the person again brings none of it back.
- **Their votes on open approval requests are void,** also if they are added again. They can't vote on the same request twice, so if it then lacks a vote, someone asks for the approval again.
- **Posts under a standing approval that ends** go back to draft at once, or are blocked if part of one is live (ADR-0085).
- **Everything else that they, their keys or their agents scheduled stops at once:** scheduled posts, and later parts still waiting, are blocked and show up under what needs attention. Series, feeds and evergreen posts pause. Each stays stopped until a member schedules or resumes it; adding the person again restarts nothing.
- **Webhooks they set up keep running,** because they belong to the workspace. The screen lists them, so whoever removes the person can turn one off or replace its secret.
- **The screen says it first.** It shows how many posts, series, feeds, evergreen posts, keys, agents and review links will stop, and links to them, so another member can take them over first. Nothing moves to someone else by itself.
- **Leaving** by oneself does the same.

**Limits and data:** open invites per workspace and invites per day are capped, so an account can't be used to send spam. The mail has a fixed text; only the names of the workspace and of the person who invites vary, as plain text. An invite's address is deleted 30 days after the invite ends. A hosted plan's member limit is checked when inviting and again when joining ([ADR-0019](0019-entitlements-boundary.md)).

**Cloudflare Access:** an invite doesn't let anyone through an Access gate in front of the instance. The operator adds the person there, and the invite screen says so.

**With signed publishing ([ADR-0096](0096-signed-publishing.md)),** joining gives access to the app only. Until an owner signs the person's rights and their key, they sign off nothing. The table above already leaves the right to approve to owners, as that ADR does.

## Why

Today only the operator's command line makes an account, always as the owner of a new workspace. A team can't work in Kronaut, and neither the rule that a second person approves nor the roles can be used. How a person gets in, and who may hand out the right to approve, is hard to tighten later: people would lose rights they were given.

## Rejected

- **Show the link so the inviter can send it by chat.** Easier without mail, but the inviter could open it first and be two people at once, which defeats an approval by someone else.
- **Let admins give the right to approve.** One admin could then make approvers of their own. ADR-0096 leaves this to owners too, so it would have to be taken away later.
- **An admin sets a password for the new person.** Two people would know it.
- **Join first and set up the second factor later.** The accounts that can publish are the ones worth stealing, and new ones have no habit to break.
- **Anyone with an address at the company's domain may join.** It needs proof that the domain is theirs, and a forgotten mailbox becomes a way in.
- **Hand a removed person's posts and keys to whoever removes them.** Someone would answer for posts and agents they never looked at.
- **Wait for the hosted version, as the roadmap has it.** Self-hosted teams need it as much.

## Consequences

- An instance without mail needs its operator for every new member.
- An admin can still weaken the approval rules, as today: `policy:write` doesn't change here.
- Someone who controls two addresses can still be two members if an owner invites both. Only an owner can give either of them the right to approve.
- The build waits for the setup of the authenticator app (slice 3 of PRD-009, #350), because joining needs it, and for the 10-minute rule of ADR-0098.
- Invites leave the hosted phase of the roadmap. The build adds Member and Invite to the glossary.

## Revisit when

A customer wants sign-in through their own company account, admins need to appoint approvers, or teams often lose time because an instance has no mail.
