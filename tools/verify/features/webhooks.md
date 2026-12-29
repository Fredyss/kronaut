# Webhooks

## Sub-features

- Add an endpoint: its URL and events. The signing secret shows once.
- Change its URL: the dialog says that a new address makes a new secret, and the new one shows once.
- Rotate the secret, send a test, turn the endpoint off and on, see its deliveries, delete it.

## How a user gets there

- **Settings → Webhooks** (`/settings/webhooks`).

## Driving it

- Adds an endpoint for one event and closes its secret.
- Types a new address, reads the hint about the secret, saves and sees the new secret.
- Deletes the endpoint.

## Gotchas

- Making, rotating and ending a secret goes through the credential broker, which the launch starts beside the server.
- No worker runs, so a test event stays queued.
