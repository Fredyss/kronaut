# Feature map

One file per feature an agent can drive. Each has the same four sections: what it covers, how a user gets there, how its drive works and what to watch out for. Its drive is `apps/server/e2e/verify/drives/<feature>.ts`; `pnpm verify:drive <feature>` runs it.

- [Composer](./composer.md): write a post, schedule it or keep it as a draft.
- [Calendar post menu](./calendar-post-menu.md): the options menu on a calendar entry.
- [Agent consent](./agent-consent.md): allow an agent through its sign-in, see it under Connected agents, revoke it; loopback warning and error page.
- [API keys](./api-keys.md): create a key, see its secret once, revoke it.
- [Channel connect](./channel-connect.md): the channel list and the add-channel dialog.
- [Approvals](./approvals.md): the approval rule, a request and the decision on the post page.
- [Analytics](./analytics.md): results by publish day, with filters by period, channel and post type.
- [Audience comments](./audience-comments.md): what people write under live posts, marked done or removed.
- [Source code link](./source-code-link.md): the link to the instance's source under Settings.
- [Review page](./review-page.md): what a review link's invitee sees, their comments, and erasing them.
- [Brand images](./brand-images.md): a brand's logo, colors, fonts and tone, and an image made from a layout.
- [Second factor](./second-factor.md): the bar, the setup link and the card under Settings → Account.
- [Group preset](./group-preset.md): the starter text a group keeps for new posts.
- [Webhooks](./webhooks.md): add an endpoint, change its address and get a new secret, delete it.
- [Workspace data](./workspace-data.md): make, download and delete an export of the workspace.
- [Workspace deletion](./workspace-deletion.md): delete the workspace, undo it, and the page for people without one.
- [Write outcome](./write-outcome.md): a save whose answer is lost, "Not confirmed", and a retry that doesn't write twice.

`pnpm check` fails when a feature file lacks a section, the list above misses a file, or a feature and its drive don't come in pairs.
