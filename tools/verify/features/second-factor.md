# Second factor

## Sub-features

- The bar above the app for a person who must have a second factor and has none.
- The card under **Settings → Account**: ask for a setup link, replace the app, make new recovery codes, remove the app.
- The setup itself: QR code, code, ten recovery codes.
- The page a setup link opens.

## How a user gets there

- The bar's link, or **Settings → Account** (`/settings/account`).
- A setup link (`/setup-link#token=…`), or a new account's first password, which goes on to `/second-factor`.

## Driving it

- Follows the bar to the account page and asks for a setup link. The instance has no mail, so the page says to ask the operator.
- Hides the bar and reloads.
- Opens a setup link that isn't valid.

## Gotchas

- The drive never sets a factor up: the signed-in owner is shared by all drives. `apps/server/e2e/second-factor.e2e.ts` does the whole setup, a replacement and the check of keys after it with a person of its own.
- The bar stays hidden in `localStorage` for a week, so a new browser context shows it again.
