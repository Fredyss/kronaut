# Verify the UI

How an agent proves a web change works: drive the real app in a browser and keep screenshots. Unit tests and `pnpm check` don't count as this proof.

The code lives in `apps/server/e2e/verify/`, next to the e2e harness it reuses. The feature map is [features/](features/README.md).

## Launch

```bash
pnpm verify:launch
```

- Run it in the background. It claims the launch lock (`.verify/launch-<n>.lock`), then builds the web app, starts a test Postgres (Docker), the server and the seed of the e2e suite, signs the owner in and prints `ready <url>`.
- It keeps running until `pnpm verify:cleanup`.
- A second launch is refused before it builds anything while another instance is starting, running, or alive without answering. The lock stays held as long as its process lives, however long the boot takes; a lock whose process is gone is free. A launch takes over a gone lock by creating the next numbered lock file with its content in one step; only one launch can create that number, and a launch that finds a newer lock beside its own backs off. Numbers are never reused: a stopping launch and cleanup mark the newest lock released instead of deleting it.
- Every command reads the same status:
  - running: the stored pid is alive and its address answers `GET /healthz`;
  - starting: no state yet, but a live process holds the lock. If that pid is a reused one and no launch, run `pnpm verify:cleanup --forget`;
  - unanswered: the pid is alive but nothing answers. It may be the launch or a reused pid, so nothing signals it. Stop the launch with `kill <pid>` (SIGTERM, or Ctrl-C where it runs), or run `pnpm verify:cleanup --forget` if the pid isn't the launch;
  - stale: the pid is gone;
  - broken: `state.json` can't be parsed.
- Each launch keeps its session in `.verify/owner-<pid>.json` and removes only its own files when it stops, so a launch that stops late never removes another launch's state.
- Ctrl-C stops the instance, also during boot. A second Ctrl-C exits at once.
- The seed: one owner (`owner@kronaut.test`, sole member), one Bluesky channel, and in a workspace of their own a person with an authenticator app (`coded@kronaut.test`). Nothing reaches a real network.

## Doctor

```bash
pnpm verify:doctor
```

Read-only. Checks the status above, `GET /healthz` (not `/readyz`: no publish worker runs, so readiness stays 503) and the signed-in session (`GET /v1/me`). Run it before the first drive and after every failed drive. A `FAIL` line says what to do next.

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

- Running: stops the instance, waits for it to exit (SIGKILL after 15 s), then removes only that launch's state and session and releases its lock, so a launch started meanwhile keeps its own. A pid that survives SIGKILL keeps its files. It keeps `.verify/evidence/`.
- Stale, broken or none: signals nothing, removes `state.json` and the session files of the stored launch and of every launch that is gone, and marks the lock released unless a live launch holds it. It keeps the session of a live pid that isn't the stored one: a launch still signing in removes its own when it stops; for a reused pid the file goes at the first cleanup after that process exits.
- Starting or unanswered: changes nothing and says what to do.
- A pid it may not signal: changes nothing and says so.
- `pnpm verify:cleanup --forget` does the same file cleanup, also releases a lock a live process holds, and signals nothing, whatever the status.

Run cleanup after the last drive and after a launch that failed halfway.
