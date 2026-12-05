# Goal

Kronaut is the place where a person connects any agent, through the REST API or MCP, and has it plan posts for many networks and many accounts, while a human keeps control of what gets published.

Work is chosen from this goal, not from a task list. Whoever plans the next piece of work, a person or an agent, picks what moves the outcomes below the furthest and stays inside the [ADRs](adr/README.md). How a goal becomes work is in [ADR-0083](adr/0083-goal-driven-planning.md).

## Who it's for

Business owners and anyone else who wants their posts planned without learning to prompt. They may bring their own agent or use none at all.

## Outcomes, in order

1. **An agent can do the whole job.** Through the API or MCP it reads the brand context, drafts, attaches media, asks for approval, schedules, and reads the result. Nothing in that path needs the web UI except the human approval.
2. **It works live.** A network counts only once it has published live from a fresh app registration. Shipped but untested is not done.
3. **Approval doesn't slow a trusted agent down.** A human can approve once for a key, a channel and a time window, instead of once per post.
4. **The brand is defined once, not prompted each time.** Logo, colours, fonts, tone and layouts are stored data. A post made for a brand follows them exactly; the logo and layout are placed by code, never drawn by a model.
5. **A beginner gets a good result.** Kronaut suggests the way to the best result, including which outside tool fits a job, and offers ready versions to pick from.

## Done for the first release

- Outcome 1 holds on `main` and is proven by one agent run, from a draft to a live post, on at least two networks.
- Outcome 3 is built ([ADR-0084](adr/0084-standing-approval-for-an-api-key.md)).
- The self-hosting guide gets a new owner from an empty server to that agent run.

Outcomes 4 and 5 come after the first release.

### What counts as proof

A line above is done only when evidence from outside the repository backs it. A merged PR or a green test run is not proof.

- **The agent run:** one fixed brief, run 10 times through MCP by each of two agents from different vendors, passes at least 9 times for each agent. A pass goes from reading the brand context through drafting, attaching media, approval by a standing approval, scheduling and publishing, to reading the result back. The logs of every run are kept, failures included.
- **A live post:** each network in the run has a permalink that opens while logged out, recorded with its date.
- **Staying live:** a daily post to a test account on each of those networks runs 7 days in a row with no `failed` and no `unconfirmed` destination.
- **Self-hosting:** someone who didn't write the guide, or a fresh agent in a clean machine, gets from an empty server to the agent run with the guide alone and no help. Each place they get stuck is fixed in the guide.

Proof runs use test accounts only, never a production account.

## Not goals

- **Matching another scheduler feature for feature.** A network or a feature is built when the goal or a user asks for it, not to complete a list.
- **An agent that publishes alone.** No API key, MCP tool or agent approves, connects channels or changes policy.
- Everything under "Never" in [Scope and risks](architecture/10-scope-and-risks.md#non-goals).

## Open decisions

These belong to the maintainer and block the outcome they name:

- **Outcome 4:** what a brand's style holds and how an image is put together from it.
- **Outcome 5:** whether Kronaut gets an assistant of its own. [ADR-0039](adr/0039-server-side-ai-has-zero-tools.md) allows one that returns drafts only; anything more needs a new ADR.
