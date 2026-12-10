# ADR-0091: Kronaut is licensed under AGPL-3.0-only

- **Status:** Accepted
- **Date:** 2026-12-10
- **Deciders:** Frederik Schlentc
- **Area:** Licensing
- **Amends:** [ADR-0025](0025-owner-first-product-with-agency-seams.md) (its premise that the licence blocks a competing hosted service)
- **Enforced by:** `LICENSE.md` and the `license` field of every package; the dependency gate (`pnpm licenses:check`) for what may ship with it

## Decision

From the commit that adds this ADR on, Kronaut is licensed under the GNU Affero General Public License, version 3 only (SPDX `AGPL-3.0-only`). It replaces FSL-1.1-ALv2.

- Anyone may self-host, read, change and share Kronaut, including a business that runs it for itself or for its clients.
- Anyone who lets people use a changed Kronaut over a network must offer them the source of that changed version (section 13).
- Versions published before this change stay available under the FSL-1.1-ALv2 terms they were published with, including their two-year Apache-2.0 conversion. This change can't take those terms back, and doesn't try to.
- "Only", not "or later": a future AGPL version applies only if the licensor chooses it.
- The licensor keeps the right to license Kronaut under other terms as well. Every external contribution needs a signed CLA that allows this, as before.
- The name and logo "Kronaut" are not licensed by the AGPL (section 7(e)). A fork offered to others should use its own name; the legal review confirms how far that reaches.

## Why

Self-hosting takes a server, network app reviews and upkeep, which most people won't do; they will use a hosted Kronaut. The self-hosters who do it gain most from a licence they already trust, and an OSI-approved licence removes the main objection a source-available one draws. A hosted copy run by someone else must still pass each network's own app review, must offer its users the source of any change it makes, and shouldn't use the name.

## Rejected

- **Keep FSL-1.1-ALv2:** it blocks competing hosting for two years, but it isn't open source, and self-hosters judge it that way.
- **AGPL-3.0-or-later:** it lets a future licence version, written by someone else, change the terms.
- **MIT or Apache-2.0:** anyone could take the code into a closed hosted service without giving changes back.
- **Open core (an open core with closed hosted-only features):** two codebases and a line to police; nothing needs to be closed today.

## Revisit when

A hosted copy under another name takes customers by running Kronaut with no changes of its own, or a customer needs terms the AGPL doesn't allow. The answer then is a commercial licence beside the AGPL, which the CLA keeps possible.
