# ADR-0115: Webhooks wait for a person after a restore

- **Status:** Accepted
- **Date:** 2026-12-27
- **Deciders:** Frederik Schlentc
- **Area:** Operations & security
- **Amends:** [ADR-0020](0020-restore-quarantine-and-instance-fencing.md) (what a restore holds back), [ADR-0111](0111-agents-wait-after-a-restore.md) (what a restore pauses), [ADR-0069](0069-outgoing-webhook-delivery.md) (when a delivery is sent)
- **Enforced by:** nothing yet. Planned with the build: `RES-04 restore_pauses_webhooks` in the [security tests](../reference/security-tests.md)

## Decision

Every restore also puts each webhook endpoint it brings back into the **restore pause** of ADR-0111. Nothing is sent to a paused endpoint until a person confirms it. A restore is what ADR-0111 calls one: an import, or `kronaut restore-complete`. A copy of the database that starts in any other way pauses no endpoint, also not under another instance id, so that command has to run before the app starts. A send already under way when the pause begins can still arrive once.

- **What pauses:** every endpoint in every workspace, one by one, also one that is turned off. A second restore pauses all of them again. One made after the restore isn't paused.
- **Events wait.** What happens during the pause is recorded and goes out after the confirmation, once publishing is released (ADR-0020). An endpoint that is turned off records nothing, and turning one off ends what waits, as always. Events older than 30 days are deleted, as always, so an endpoint confirmed later than that has lost its oldest ones.
- **A receiver may hear of something twice.** An event in the backup that was delivered after it was made comes again with the same id. What happened only after the backup and is found again is a new event with a new id.
- **Who confirms:** an owner, or an admin who reaches the whole workspace, in the app, with recent authentication (ADR-0098). There is no "confirm all", and no key, agent, command or passing of time confirms.
- **A confirmation starts the failure count anew** and changes nothing else. The endpoint signs with the secret the backup held, unless it is replaced first. If the receiver has a newer secret, make a new one in Kronaut and give it to the receiver before confirming; otherwise the receiver refuses what waited until the attempts run out.
- **Changing the endpoint doesn't confirm it:** not a new address, a new secret, or turning it off and on. Deleting it works during the pause.
- **The database holds the pause,** as in ADR-0111.

## Why

A backup can't know that an endpoint was deleted after it was made, or that its secret was replaced because it had leaked. Without the pause, Kronaut would send events of the workspace to an address that someone removed on purpose. Only a person knows that.

## Rejected

- **Turn the endpoints off instead.** Turning one off drops the events that wait, so a receiver would miss what happened until someone turned it on.
- **Leave them on, because events carry no content or secrets.** They still tell an address that was removed what is posted, with a link to it, when and on which channel.
- **Drop the events of the pause.** An integration that counts on them would be wrong without a sign of it.

## Revisit when

ADR-0111 is revisited.
