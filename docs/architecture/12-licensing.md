# License

**Decision: AGPL-3.0-only from the commit that adds [ADR-0091](../adr/0091-agpl-licence.md).** Public since 2026-10-27; the versions published before it stay available under FSL-1.1-ALv2, including their Apache-2.0 conversion. Files: `LICENSE.md` (the verbatim AGPL-3.0 text), `NOTICE`.

| Option | Verdict |
|---|---|
| **AGPL-3.0-only** | ✅ Open source (OSI). Free to self-host, change and share, also for a business serving its clients. Whoever offers a changed version over a network must offer its source. |
| FSL-1.1-ALv2 | ❌ Blocks competing hosting for 2 years, but isn't open source; it was the licence until ADR-0091. |
| AGPL-3.0-or-later | ❌ A future licence version, written by someone else, could change the terms. |
| MIT / Apache-2.0 | ❌ Anyone can take it into a closed hosted service. |
| Open core | ❌ Two codebases and a line to police; nothing needs to be closed today. |

Rules:
- **Copyright holder:** a person now. If a company is founded for the SaaS, the person transfers the copyright to it in writing.
- **CLA from the first external PR** (CLA Assistant): contributors grant the licensor the right to relicense. Without a CLA, each contributor keeps the rights to their part, and a commercial licence beside the AGPL becomes impossible.
- **Name:** the AGPL doesn't license the name or logo "Kronaut" (section 7(e)); a fork offered to others should use its own name, which the legal review confirms.
- **Source for network users (AGPL section 13):** a changed Kronaut run for others must offer its users its source. Settings shows every signed-in user a **Source code** link to the upstream repository; a fork sets `KRONAUT_SOURCE_URL` to its own source ([Self-hosting guide](../guides/self-hosting.md)). The login page has no link.
- **Dependency license gate (`pnpm licenses:check`, part of `check`):** covers production dependencies only. Allow MIT, MIT-0, Apache-2.0, BSD-2/3, ISC, 0BSD, BlueOak, CC0, MPL-2.0 (file-level), Python-2.0 and Unlicense. Block GPL/AGPL/LGPL in bundled JS, SSPL, BUSL, and unknown licenses: third-party copyleft code would stop a commercial licence beside the AGPL. Exceptions are listed by package with a reason in `tools/licenses/policy.ts`. The one for a font is the web app's, Geist (OFL-1.1): the licence covers the font files, not the code that uses them. `THIRD_PARTY_NOTICES` is generated in the Docker build (server and web dependencies) and never committed.
- **Network logos** (`apps/web/src/base/providers/networks.svg`) are path data from Simple Icons 16.41.0 (CC0-1.0), except LinkedIn's, which that set doesn't have and which is drawn for Kronaut. The marks belong to their owners and only name the network a channel is on.
- **Fonts for brand images** (`packages/media/fonts/`) are 12 families under OFL-1.1, unmodified. `sources.json` records the package and SHA-256 of each file, `licenses/` holds each licence text, and `tools/licenses/fonts.test.ts` fails on a file that isn't recorded. The notices list them. An image made with a font isn't under the font's licence.
- **ffmpeg** runs as a separate subprocess and is never linked. It is built unmodified from pinned upstream FFmpeg and x264 release sources in a minimal configuration (ADR-0054); that build is GPL, and the image's notices record the exact sources. sharp's prebuilt libvips (LGPL) is dynamically linked and allowed by an explicit exception.
- **Legal review** of the AGPL + SaaS terms before Phase 3 launch.

## Licensing formalities

The licensor is currently **Frederik Schlentc (personal)**. Before the repo goes public:
- [ ] Decide on a company for the SaaS. If one is founded: a written copyright assignment, then update `LICENSE.md` and `NOTICE`.
- [x] Confirm the CI dependency-license gate passes.
- [ ] Set up the CLA bot before accepting the first external PR. Until then, [CONTRIBUTING](../../CONTRIBUTING.md) says external PRs aren't merged.
- [ ] Have a lawyer review the AGPL choice, the trademark on the name and the clean-room statement in `NOTICE`.
- [ ] A legal organisation is needed for LinkedIn Community Management API (Pages) and Meta business verification on the hosted apps. Factor this into the company decision.
- [ ] Get a legal view on audit retention when a workspace is deleted. The current default deletes the workspace's audit rows with it ([ADR defaults](../adr/README.md#defaults)).
- [ ] TikTok audit terms vs self-host: Kronaut builds TikTok for self-hosters too, private-only until audited (ADR-0087). Confirm that a self-hoster's own app may apply for the audit.
- [x] Generate `THIRD_PARTY_NOTICES`.
- [x] Add `SECURITY.md` (private vulnerability reporting) and `CONTRIBUTING.md`.
- [x] Publish as a **fresh public repo** with one squashed commit under the GitHub noreply email, so the private history (and the personal email in old commits) stays private. Rename this repo to `kronaut-private` first.
- [x] On the public repo: secret scanning with push protection, Dependabot alerts, private vulnerability reporting, a ruleset on `main` (PRs only, no force-push or deletion), and approval before fork PRs run workflows.
