# Composer

## Sub-features

- Text, channel choice and the when-fieldset: publish now, schedule, keep as draft, add to queue (only for a channel with a queue).
- The submit button follows the mode: Publish now, Schedule, Save draft, Add to queue, or Request approval when the approval rule is on.
- A delay for each reply and the first comment, shown in the preview too.
- Per-network limits: text over a channel's limit disables the submit button.

## How a user gets there

- **Create post** on the calendar opens the composer as a dialog over it (`/?compose=new`).
- `/compose` opens it as a page. The drive uses the page.
- After submitting, the app goes to the post page (`/posts/<id>`).

## Driving it

- Schedules a post a week ahead at 10:30 and checks the post page.
- Finds it in the calendar list view (`/?view=list&date=<date>`) as Scheduled.
- Keeps a second post as a draft and checks its post page says Draft.
- Sets 30 minutes for a reply, saves the draft and opens it again with the same delay.

## Gotchas

- No publish worker runs, so **Publish now** only queues the post: it stays Scheduled and never reaches Bluesky. Don't drive a claim that something published.
- The draft mode's radio is **Keep as draft**, but its button is **Save draft**.
- With the approval rule on, the button reads **Request approval** instead of **Schedule**. The [approvals](./approvals.md) drive turns the rule off in its teardown.
