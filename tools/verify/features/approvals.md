# Approvals

## Sub-features

- The workspace approval rule in settings: posts need approval, how many approvals, whether requesters can approve their own posts, whether clients can approve through a review link, and the tolerance for later edits.
- A request from the composer (**Request approval**) or from a draft's post page.
- The warnings an approver sees while a request is open: hidden characters, direction controls, suspicious links, and the list of every host the content links to. They sit right above the decision buttons, or in the approval section for someone who can't decide.
- The decision on the post page: Approve, Reject or Ask for changes in the bar at the bottom, or Withdraw for your own request. After a decision the next waiting post opens, with a notice on top that says what was decided. After an approval the notice also says that the post isn't scheduled yet and offers to schedule it at the approved time, or links to the post to pick a time; when more approvals are needed, it says that instead. Approved posts without a schedule stay in the notice until they are scheduled or the person leaves the post page.
- The **To approve** queue beside the post, which lists every post that waits.

## How a user gets there

- **Settings → Approvals** (`/settings/approvals`) for the rule.
- The post page (`/posts/<id>`) for the decision, in the bar at the bottom; its **Approval** section shows the request.

## Driving it

- Turns the rule on with self-approval allowed.
- Schedules a post with a reply through **Request approval** and sees the request open.
- Sees the warnings for the hidden character and the deceptive link in its text.
- Sees the reply on the post page before deciding.
- Approves it on the post page, sees it approved and reads in the notice that it isn't scheduled yet.
- Schedules it at the approved time from the notice and sees it scheduled in the calendar.
- Its teardown turns the rule off again. The teardown runs after a failed step too.

## Gotchas

- **Needs action** (`/inbox`) is not an approvals inbox: it lists only destinations that failed, are blocked, unconfirmed or wait for a manual post. Requests show on the post page; for a person who can approve, the page also links to the first waiting post.
- The seed has one member, so the drive approves its own request. Self-approval counts only when the rule allowed it before the request was made.
- An approved post isn't scheduled by the approval; the notice and the post page then offer to schedule it. Both show a **Schedule as approved** button on the approved post itself, so the drive looks inside the notice.
- The rule is workspace-wide, and with it on the composer's button reads **Request approval**. The teardown switches it off even after a failed step. If the teardown itself fails, the drive reports it as a failure: run cleanup and launch again.
- A decision asks for the password again when the session is older than 12 hours.
