# Factory metrics

One row per task, factory-built or interactive, added when the task merges or is abandoned. The rule and the decision it feeds are in the AI-factory repo, `docs/handoff.md` ("Measurement").

- **Built by:** `factory` or `interactive`. A task the factory started and a session finished is `factory`, with `paused` in Rounds.
- **Factory commit:** `git -C <factory checkout> rev-parse HEAD` at the run; `-` for interactive.
- **Implementer model:** the model the code step ran on; `default` while the factory can't set one per role.
- **Rounds:** how many rounds the factory ran, whether or not the review passed. Add `paused` when the task stopped at the round limit or on another pause, for example `3 paused`; `-` for interactive.
- **Owner minutes:** spec / review / rework.
- **Cost:** from the board for factory runs, from `/cost` for interactive ones.
- **Ended:** `merged as is`, `merged after rework` or `abandoned`.

| Task | PRD | Built by | Factory commit | Implementer model | Rounds | Owner minutes (spec / review / rework) | Cost | Ended | PR |
|---|---|---|---|---|---|---|---|---|---|

## Before this log

Built by the factory before the log started; nothing was recorded per task, so they don't count towards the decision:

- PRD-003, TASK-003 to TASK-008: merged in #172 after review fixes.
- PRD-004, TASK-009 to TASK-012: merged in #178 after review fixes.
