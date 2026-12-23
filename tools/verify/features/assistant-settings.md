# Assistant settings

## Sub-features

- The page that turns the assistant on or off for the workspace. It names the AI company and every kind of data that is sent, and says what to know first.
- It asks for a reload when the server sends more than the page can describe, and says so when the operator hasn't set the assistant up.
- A card under Settings → System with the model and the month's spending, for the operator.

## How a user gets there

- `/settings/assistant`. No menu links it until the assistant can be asked (slice 4 of [PRD-011](../../../docs/specs/PRD-011-built-in-assistant.md)).

## Driving it

- Opens the page, sees Anthropic and the list, and turns the assistant on with the keyboard.
- Reloads, sees it still on, and turns it off.
- Opens Settings → System and sees the card: nothing spent of a cap of $10.

## Gotchas

- The verify instance has a made-up key and a model, so the assistant counts as set up. Nothing calls the AI company.
- The setting belongs to the workspace, so the teardown turns it off.
