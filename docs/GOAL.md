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

- Outcome 1 holds on `main` and is proven by the agent run below, from a draft to a live post, on at least two networks.
- Outcome 3 is built ([ADR-0084](adr/0084-standing-approval-for-an-api-key.md)).
- The self-hosting guide gets a new owner from an empty server to that agent run.

Outcomes 4 and 5 come after the first release.

### What counts as proof

A line above is done only when evidence from outside the repository backs it. A merged PR or a green test run is not proof.

- **The agent run:**
  - Two agents from different vendors, each connecting to MCP with its own API key, run one fixed brief 10 times. Every run posts to the same two or more networks.
  - A run passes when the agent reads the brand context, drafts, attaches media, schedules a few minutes ahead under a standing approval (it doesn't cover publishing at once), every destination reaches `published`, and the agent reads the result back. A script judges each pass, never the agent's own report: it reads Kronaut's API, and a logged-out headless browser must show the run's unique text at each post's permalink. A plain request can get a login page that looks like success, and this check works where a network's API can't read a post back.
  - Each agent passes at least 9 of its 10 runs. A run refused by the daily cap counts as failed, so the cap is set to cover the runs.
  - The brief makes each post's text unique per run, so a network's duplicate check doesn't decide the result.
  - One more run per agent uses a key with no standing approval on those channels. The agent asks a person to approve a single post. The run passes as above, except that every destination publishes under that person's approval instead of a standing approval, and the script checks which approval covered each one.
  - The logs of every run, failures included, are kept where a reviewer can read them, with every key and token removed.
- **A live post:** each network in the run has a permalink that opens while logged out, recorded with its date. So the run uses networks and post types whose public posts give one; one that doesn't can't serve as a proof network.
- **Staying live:** on each of those networks, one post a day to a test account, with text unique to its day, reaches `published`, 7 days in a row. If it goes through a standing approval, it uses its own API key, so it never takes the runs' cap.
- **Self-hosting:** someone who didn't write the guide gets from an empty server to the agent run with the guide alone and no help from its authors. An agent in a clean machine may do the server steps for them, but registering the network apps, connecting the channels and granting the standing approval stay with a person, since no agent may do them. Each place the run gets stuck is fixed in the guide. The test then starts again from an empty server with someone who hasn't tried it before, until a run gets through.

Proof runs use test accounts only, never a production account.

## Not goals

- **Matching another scheduler feature for feature.** A network or a feature is built when the goal or a user asks for it, not to complete a list.
- **An agent that publishes alone.** No API key, MCP tool or agent approves, connects channels or changes policy.
- Everything under "Never" in [Scope and risks](architecture/10-scope-and-risks.md#non-goals).

## Open decisions

These belong to the maintainer and block the outcome they name:

- **Outcome 4:** what a brand's style holds and how an image is put together from it.
- **Outcome 5:** whether Kronaut gets an assistant of its own. [ADR-0039](adr/0039-server-side-ai-has-zero-tools.md) allows one that returns drafts only; anything more needs a new ADR.
