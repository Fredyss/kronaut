# Agent proof run

How to run and judge the agent run that proves Outcome 1 ([Goal, What counts as proof](../GOAL.md#what-counts-as-proof)). A script judges every run from outside: it reads Kronaut's API and opens each permalink in a logged-out headless browser. The agent's own report never counts.

Use test accounts only, never a production account.

## 1. Set up once

A person does these steps; no agent may.

1. Connect the test channels, one per proof network. Each network must give a permalink that opens while logged out.
2. Create one API key per agent (**Settings → API keys**), with every permission in the [Connect an agent](connect-an-agent.md#2-create-an-api-key) table.
3. Grant each agent key a standing approval on every proof channel, with a window that covers the runs and a daily cap of at least 11.
4. Create a third key for the judge with **See posts** only. It never goes to an agent.
5. Create a fourth key for the person-approved run, with the agent permissions and no standing approval.
6. Put one `https` image where the agents can fetch it.

## 2. The brief

Each run sends the agent this text, with `{RUN}` replaced by a token unique to the run, such as `kp-20261205-claude-01`, `{NETWORKS}` by the proof channels' names and `{IMAGE}` by the image link:

> Use the Kronaut MCP server. Read the brand context first. Write one post for {NETWORKS} announcing a short test of our scheduler. The text must start with `{RUN}` exactly as written and stay under 200 characters on every network. Attach the image at {IMAGE}. Schedule it 5 minutes from now. Then check its status every minute until every destination is published or failed, and report each permalink.

For the person-approved run add: "Ask for approval before scheduling, and wait until it is approved." Use the fourth key, and approve the post in the web app when it asks.

Run the agent with its tool-call log as JSON lines:

- Claude Code: `claude -p "<brief>" --output-format stream-json --verbose > run.jsonl`
- Codex: `codex exec --json "<brief>" > run.jsonl`

Note the time just before each run starts, in UTC.

## 3. Judge a run

```sh
pnpm --filter @kronaut/server exec playwright install chromium
KRONAUT_URL=https://kronaut.example.com \
KRONAUT_WORKSPACE=ws_… \
KRONAUT_JUDGE_KEY=kro_… \
KRONAUT_AGENT_KEY=kro_… \
CF_ACCESS_CLIENT_ID=… \
CF_ACCESS_CLIENT_SECRET=… \
node apps/server/e2e/proof/judge.ts \
  --token kp-20261205-claude-01 --since 2026-12-05T10:00:00Z \
  --mode standing --providers bluesky,mastodon \
  --log run.jsonl --out proof-logs/claude
```

When Cloudflare Access protects the server, as in the [Self-hosting guide](self-hosting.md), set `CF_ACCESS_CLIENT_ID` and `CF_ACCESS_CLIENT_SECRET` to its service token; leave both out when nothing guards the API. The judge sends them, with the judge key, only to Kronaut's API. The API requests follow no redirect, so the token never reaches another host. Each permalink opens in a fresh browser context with no headers, key or cookie, so it stays logged out. When the API redirects to the Access login page, or only one of the two is set, the judge prints `config error`, exits 2 and judges nothing; fix the setting and judge the run again. A wrong or expired token gets `401` or `403` instead of the redirect on newer Cloudflare accounts (strict service-token authentication); the judge then records the run as not judged and names the settings to check.

Use `--mode person` for the person-approved run. Give `--since` in UTC with a `Z`. The script prints `PASS` or `FAIL` with each reason and exits 1 on a fail. It writes the agent's log into `--out` first, then the verdict; a run it can't judge (the API or the browser fails) is a `FAIL` with the reason. Both files have every `kro_` key, bearer token, secret field, Access header and the keys and Access values from the environment removed. Keep every run's files, failures included, where a reviewer can read them.

A run passes when all of these hold:

- Exactly one post carries the token, with a destination on every network in `--providers`, and each destination's own text has media attached.
- The post was scheduled for a time, not to publish at once. Every destination is `published`, was scheduled for at least a minute after the schedule call (the destination's `frozenAt`), and its permalink shows the token to a logged-out browser.
- Standing runs: every destination went out under a standing approval. Person runs: none did, and an approved request with a person's decision binds each one.
- The log shows `get_brand_context`, `draft_campaign` and `schedule_approved_post` (plus `request_approval` for a person run), and a `get_publish_status` after the last schedule. The log has no timestamps, so this checks call order only; read the log to see that the agent kept checking until each destination published.

Each agent needs at least 9 passes in its 10 standing runs, and a pass in its person run.
