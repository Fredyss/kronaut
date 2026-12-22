# Approvals

## Sub-features

- The workspace approval rule in settings: posts need approval, how many approvals, whether requesters can approve their own posts, and the tolerance for later edits.
- A request from the composer (**Request approval**) or from a draft's post page.
- The decision on the post page: Approve, Reject or Ask for changes in the bar at the bottom, or Withdraw for your own request. After a decision the next waiting post opens, with a line on top that says what was decided.
- The **To approve** queue beside the post, which lists every post that waits.

## How a user gets there

- **Settings → Approvals** (`/settings/approvals`) for the rule.
- The post page (`/posts/<id>`) for the decision, in the bar at the bottom; its **Approval** section shows the request.

## Driving it

- Turns the rule on with self-approval allowed.
- Schedules a post with a reply through **Request approval** and sees the request open.
- Sees the reply on the post page before deciding.
- Approves it on the post page and sees it approved.
- Its teardown turns the rule off again. The teardown runs after a failed step too.

## Gotchas

- **Needs action** (`/inbox`) is not an approvals inbox: it lists only destinations that failed, are blocked, unconfirmed or wait for a manual post. Requests show on the post page; for a person who can approve, the page also links to the first waiting post.
- The seed has one member, so the drive approves its own request. Self-approval counts only when the rule allowed it before the request was made.
- An approved post isn't scheduled by the approval; the post page then offers to schedule it.
- The rule is workspace-wide, and with it on the composer's button reads **Request approval**. The teardown switches it off even after a failed step. If the teardown itself fails, the drive reports it as a failure: run cleanup and launch again.
- A decision asks for the password again when the session is older than 12 hours.
