# ADR-0074: A `trial_access` setup caveat kind

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** Frederik Schlentc
- **Area:** Providers, admin UI
- **Spec:** [Provider contract](../architecture/03-provider-contract.md), [Provider facts](../reference/provider-facts.md)
- **Amends:** [ADR-0073](0073-provider-setup-guides.md) (adds one kind to `setupCaveats`; narrows and renames Pinterest's `availability.caveatKey`)

## Context

ADR-0073 fixes six `setupCaveats` kinds. The second batch of setup guides covers Pinterest, and none of the six describes what an owner meets there. Pinterest's official docs, checked 2026-11-30:

- **Review before credentials:** "Connect app" submits a request form, Pinterest reviews it and answers by email, and the app ID and secret exist only after approval (provider-facts P9).
- **Trial access:** an approved app starts on Trial. Pins and boards it creates are visible only to their creator, and rate limits are daily. Standard access needs an Upgrade request with a screen recording of the OAuth flow (provider-facts P2).

`app_review` doesn't fit: its message says only accounts the owner manages can connect. Trial limits who sees the posts, not who connects. Who may connect is a separate, connect-time fact: apps registered on or after 2026-09-14 may be refused non-business accounts (`business_account_required`), which stays with `availability.caveatKey`. The `trial_access` message therefore says nothing about who can connect.

## Decision

- Add the kind `trial_access` to `setupCaveats`: the network approves the app before it issues credentials, and until a further upgrade the app runs with reduced access, such as posts visible only to their author.
- It follows ADR-0073's rules: a `checked` date, one message in en, sk and cs, and conformance rejects unknown kinds.
- Pinterest declares it in the second batch.
- Pinterest's connect-time `availability.caveatKey` covers only who may connect: an app registered on or after 2026-09-14 may be refused non-business accounts. It is renamed from `pinterest_trial_and_manual_pins` to `pinterest_business_accounts`, and its message, when one is written, carries no Trial facts. Nothing renders the key yet, so the rename changes no behaviour. The manual-pins rule ADR-0073 also gave this key already lives in the manifest's `manualOnly` flag (ADR-0064), which blocks the jobs and needs no caveat.

## Options considered

- **Chosen:** a separate kind.
- Rejected: reuse `app_review`. Its message would tell the owner the wrong thing about who can connect.
- Rejected: put the Trial facts in Pinterest's guide steps only. Steps have no `checked` date, and a tier that blocks public posts is exactly what caveats are for.

## Consequences

- One more caveat message to write and translate; the kind list in core, the conformance test and the web's caveat map grow by one.
- Revisit when: Pinterest drops the Trial tier, or a second network's tiering needs wording this kind can't carry.
