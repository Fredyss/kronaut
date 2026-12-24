# Repo layout

pnpm workspace. Every package is TypeScript strict, ESM, built with `tsc -b` project references.

```
apps/
  server/                 src/main.ts --role=all|api|worker|media|broker ; src/cli.ts
                          src/<tier>/<feature>/: one folder per product concept, inside its tier folder;
                          src/base/<folder>/ for shared layers (13-code-structure.md)
                          src/entitlements/ (planned): the only place MODE is compared with 'saas' (ADR-0019)
  docs/                   the docs site, docs.kronautai.com: content/*.md plus pages made from the manifests, openapi.json and the
                          self-hosting guide; built to static files, never deployed with the app's image
  web/                    Vite SPA; src/<tier>/<feature>/ and src/base/ as on the server, src/routes/ for pages
packages/
  core/                   domain types, state machine, errors
  compose/                text counters, serializers, validate()            browser-safe
  contract/               defineRoute registry → openapi.json
  sdk/                    generated client (web, public API, MCP)
  i18n/                   message catalogs (en/sk/cs: the app, with emails and the CLI apart) and compiled Paraglide modules; browser-safe; shared by web and server
  db/                     Kysely types, migrations/, withTenant(), sweep functions
    schema/v1.sql         normative v1 schema; migrations are tested against it
  credentials/            token vault; only the folders named in 13-code-structure.md may import it (checked)
  egress/                 the only module allowed to import undici or call fetch
  media/                  storage interface, signing, validation, re-encode
  providers/
    src/_kit/             PKCE, multipart, public send, status mapping, Meta helpers
    src/<id>/             manifest.ts, runtime.ts, runtime.test.ts, one module per concern
                          exports: @kronaut/providers/manifests (browser-safe)
                                   @kronaut/providers/runtime  (server only)
  ui/                     styled UI primitives with no translated text (13-code-structure.md); network previews live in apps/web
site/                     the public website, kronautai.com: static files with no build step, outside the workspace and the image
infra/
  compose/                compose.yaml for self-host and local dev
  docker/                 image build
tools/                    repo scripts (lint helpers, license gate, image scan)
  biome/                  GritQL lint plugins, wired in biome.json
  lint/                   Vitest lint tests (Biome rule self-test, repo structure)
docs/
  architecture/           this spec, one chapter per concern
  adr/                    architecture decision records (normative)
  guides/                 operator guides
  reference/              provider facts and test catalogues
  reviews/                dated review notes
.github/workflows/        CI
.devcontainer/            Claude Code dev container (docs/guides/claude-devcontainer.md)
```

Dependency direction: `apps → packages`, never the reverse. Apps never import each other: the web app reaches the server only through `@kronaut/sdk`. `core` depends on nothing in the workspace. `compose` and `providers/manifests` stay browser-safe: no `node:` imports, no `credentials`, no `egress`. Biome restricted-import rules enforce the boundaries.

Enforced by: `biome.json` (restricted imports and globals, with the GritQL plugins in `tools/biome/`) and the Vitest tests in `tools/lint/`, which also prove each rule fires at a covered path and stays quiet at an exempt one.
