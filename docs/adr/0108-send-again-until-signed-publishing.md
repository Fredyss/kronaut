# ADR-0108: "Send again" until signed publishing

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0095](0095-credential-broker.md) ("A send that may have reached the provider is never repeated on the app's word")
- **Enforced by:** nothing yet. Planned: broker tests for every row of the send record's outcome table in [PRD-010](../specs/PRD-010-credential-broker.md).

## Decision

A **re-send** is sending a part again although it may already be live. Until [ADR-0096](0096-signed-publishing.md) enforces sign-offs, the broker accepts one on the app's request.

- Only a person in a session may ask for it, by scheduling the destination again and confirming the duplicate warning. An API key, a connected agent, the assistant, a series, an evergreen pool and a feed can't; their destination waits for a person. Until ADR-0096 the app checks this, because the broker can't.
- The request names the one send it follows and allows one more. It counts only when that send is no longer running in the broker, and not after a restore.
- If the re-send is refused, the first send may still be live, so another one needs a new confirmation.
- Nothing else re-sends: no retry, no worker, no restart and no reaper. For those, ADR-0095's sentence holds as written.

From the day ADR-0096 enforces sign-offs, a re-send needs a new sign-off, as that ADR says, and this one ends.

## Why

Without signed publishing the broker can't tell a person's request from the app's. Refusing would take a button from people, while the app could still ask for the same content as a new post. What a post may contain and who allowed it is ADR-0096's question, and it closes this one too.

## Rejected

- **Switching "Send again" off for unconfirmed posts until ADR-0096.** It keeps ADR-0095 to the letter. People would duplicate the post and have the copy approved instead, for almost no added safety.
- **Letting keys and agents confirm.** They would accept a risk that a person has to answer for.

## Revisit when

ADR-0096 enforces sign-offs: this decision ends then.
