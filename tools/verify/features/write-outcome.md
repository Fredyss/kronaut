# Write outcome

## Sub-features

- A keyed write whose answer is lost (network error or 5xx) shows "Not confirmed" with **Try again** and "Trying again won't do it twice."
- **Try again** resends under the same idempotency key, so the server replays the first result instead of writing twice.
- The retry offer hides on the first edit of the form.

## How a user gets there

- Any form that saves through a keyed write. The drive uses **Settings › Brands** (`/settings/brands`).

## Driving it

- Opens the brand settings.
- Adds a brand while the browser drops the server's answer (the request reaches the server, the response is cut).
- Sees "Not confirmed" and the retry offer, clicks **Try again**, and sees the brand listed exactly once.

## Gotchas

- The lost answer is simulated with `page.route`: the drive forwards the request with `route.fetch()`, then aborts the browser's side. The server really created the brand, which is what makes the retry a replay.
- The teardown archives the brand; brands can't be deleted.
