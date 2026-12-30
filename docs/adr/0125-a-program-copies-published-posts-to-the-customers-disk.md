# ADR-0125: A program on the customer's computer copies published posts to their disk

- **Status:** Accepted
- **Date:** 2026-12-30
- **Deciders:** Frederik Schlentc
- **Area:** Identity, agents & security
- **Amends:** [ADR-0027](0027-frozen-scope-vocabulary.md) (one more grantable scope, `media:copy`), [ADR-0070](0070-api-key-management-and-rate-limits.md) (which key can hold it), [ADR-0078](0078-egress-is-the-only-network-path.md) (the program has a client of its own), [ADR-0088](0088-oauth-sign-in-for-mcp-clients.md) (the sign-in of an agent doesn't offer this scope), [ADR-0111](0111-agents-wait-after-a-restore.md) (confirming such a key also decides about its earlier copies)
- **Enforced by:** nothing yet. Planned with the build ([PRD-020](../specs/PRD-020-storage-after-publishing.md)): a security test that a key with only `media:copy` reaches nothing but the two copy routes, and tests of the program against a server that sends wrong names, types, sizes and contents.

## Decision

For **cold storage**, a small program runs on the customer's computer. Every few days it fetches the published posts it doesn't have yet, each once it is out on all its channels or the rest were canceled, and saves them to a folder the customer chose, such as an external disk.

- **The program asks, the server answers.** Kronaut never opens a connection to the customer and stores no password for their storage.
- **Its key can do two things:** list published posts with their files, and confirm a copy. That is the new scope `media:copy`. Only an API key can have it, with no other scope and for the whole workspace. The sign-in of an agent neither offers nor accepts it. It can't read drafts, post, or change anything else. It is made, paused after a restore and revoked like any API key (ADR-0070, [ADR-0111](0111-agents-wait-after-a-restore.md)). It works only while its owner is an owner or admin of the workspace. After a restore, the copies it confirmed before count again only once a person says so, and whoever confirms the key has to answer that.
- **A copy counts only when it is safe on the disk.** The program first writes the file to its final place, then reads it back from the disk and sends the SHA-256 of what it read. The server compares it. The list doesn't name the expected hash, so a program that didn't read the file can't confirm it by mistake.
- **Server answers are data, never instructions.** The program runs nothing it receives and takes no command, file name or folder from the server. It makes names from dates and ids, accepts only JPEG, PNG, WebP and MP4 by their content, next to texts it writes itself, stays inside its folder, and never overwrites. It deletes only its own unfinished downloads and a file it wrote in the same run that turned out wrong, so no answer of the server can make it remove an older copy.
- **It calls two addresses only:** the server's and that server's media address, both confirmed by a person, over HTTPS and without following redirects. Its key goes only to the first. A link to anywhere else is an error. ADR-0078's rules are for the server and don't bind this program, because a customer's own server may lie in a private network.
- **It doesn't update itself.** Each release is built in public CI and carries a signed proof of where it came from, and the guide shows how to check it.
- **The copies are ordinary files.** They open without Kronaut and without a key.

## Why

A server can't reach a disk on someone's desk, and it shouldn't be able to. A copy may allow the only other file to be deleted ([ADR-0123](0123-published-videos-can-be-cleared.md)), so what counts as one has to be fixed.

A program on customers' computers that takes orders from a server would hand all of them to whoever takes over that server.

## Rejected

- **Pushing to the customer's cloud storage first.** Kronaut would hold a password to each customer's storage. It can come later, through the broker.
- **The existing scopes `posts:read` and `media:read`.** They also show drafts, and neither lets a key confirm a copy.
- **Encrypting the copies.** A lost key would destroy the only copy. The guide recommends encrypting the disk with what the system offers.
- **An own agent doing it through MCP.** It would work only while that agent runs and does what it was told, and here a mistake deletes files.

## Known limits

- Whoever steals the key can read published posts, and can confirm a copy that the customer doesn't have. The waiting days still apply, the settings page shows each copy with its time and key, and the program warns when more posts are confirmed under its key than it has on the disk.
- Reading a file back right after writing it can be answered from the computer's memory. So a broken disk, or one that claims more space than it has, can pass. The guide shows how to test a new disk and says to look at some copies after unplugging it.
- A disk that breaks after the confirmation takes the copy with it. The guide says to keep a second one.

## Revisit when

Customers need a copy without a computer that runs, or a second kind of program needs its own scope.
