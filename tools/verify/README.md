# Verify the UI

How an agent proves a web change works: drive the real app in a browser and keep screenshots. Unit tests and `pnpm check` don't count as this proof.

The code lives in `apps/server/e2e/verify/`, next to the e2e harness it reuses. The feature map is [features/](features/README.md).

## Launch

```bash
pnpm verify:launch
```

- Run it in the background. It builds the web app, starts a test Postgres (Docker), the server and the seed of the e2e suite, signs the owner in and prints `ready <url>`.
- It keeps running until `pnpm verify:cleanup`.
- One instance at a time. Launch claims `.verify/launch.lock` before it boots, so a second launch is refused while the first is still starting, and it refuses while an instance answers at the stored address. A stored pid that no longer answers there counts as stale and is never signalled; a lock older than five minutes or of a gone process is free.
- The seed: one owner (`owner@kronaut.test`, sole member), one Bluesky channel. Nothing reaches a real network.

## Doctor

```bash
pnpm verify:doctor
```

Read-only. Checks the process, `GET /healthz` (not `/readyz`: no publish worker runs, so readiness stays 503) and the signed-in session (`GET /v1/me`). Run it before the first drive and after every failed drive. A `FAIL` line names the next command.

## Drive

```bash
pnpm verify:drive <feature> [--headed]
```

- Runs the feature's drive from `apps/server/e2e/verify/drives/<feature>.ts` and exits 1 on the first failed step or a failed teardown.
- To check a change the drives don't cover, add a step to the feature's drive, or a new feature: a feature file here plus a drive there. `pnpm check` fails until both exist and the index links the file.
- Selectors go by role and accessible name from the Paraglide `en` messages, as in the e2e specs. No CSS selectors, no `data-testid`.
- A drive that changes workspace-wide state (a setting, a rule) restores it in its `teardown`. The teardown runs after a failed step too, and a failed teardown fails the drive.
- Each run uses a fresh 6-character `ctx.run` token. Put it in every text the drive creates, since drives share one database.
- The e2e suite runs every drive (`verify.e2e.ts`), so a drive that breaks fails CI.

## Evidence

Each drive writes `.verify/evidence/<time>-<feature>/`:

- `NN-<step>.png`: a screenshot of the viewport after each step, and after the failed one (not full-page: resizing closes open menus);
- `trace.zip`: the Playwright trace (`pnpm --filter @kronaut/server exec playwright show-trace <path>`);
- `result.json`: the steps, `ok`, the failed step and its error, and the teardown's error.

A step whose screenshot fails still counts; its screenshot is `null` and the run keeps its trace and `result.json`.

A claim that the UI works names the run folder and the screenshot that shows it. The screenshots for a PR body come from here.

## Cleanup

```bash
pnpm verify:cleanup
```

Stops the instance that launch started and removes its state, lock and session file. While a launch is still starting, it leaves it alone and says so. It keeps `.verify/evidence/`. Run it after the last drive and after a launch that failed halfway.
