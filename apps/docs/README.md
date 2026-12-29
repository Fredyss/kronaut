# Docs site

The public documentation of Kronaut at docs.kronautai.com: static files built from Markdown and from the code.

- **Write:** pages are in `content/`, one `# Title` and a one-line description first. A new page also goes into the menu in `src/outline.ts`.
- **Never copy a fact the code knows:**
  - `{{networks}}`, `{{limits:<id>}}` and `{{setup:<id>}}` take limits and setup steps from the provider manifests and the app's own guide texts.
  - The API reference comes from `packages/contract/openapi.json` and lists only what an API key may use.
  - The self-hosting pages are the sections of `docs/guides/self-hosting.md`. A new section there needs a line in `src/guide.ts`; the build says so.
- **Say only what the current version does.** Names of buttons are the app's own English texts.
- **Search script:** `src/client/docs.ts` runs in the reader's browser. The build only strips its types, so it can import nothing but types.
- **Look at it:** `pnpm --filter @kronaut/docs build`, then `npx serve apps/docs/dist/site`.
- **Checks:** the build fails on a broken link or anchor. The tests compare the pages with the MCP tools and the API routes, and run the webhook samples.

## Build it on a server

Only Docker is needed. Run this at the repository root, and again after every `git pull` that changes the docs:

```sh
mkdir -p apps/docs/dist/site && chmod 755 apps/docs/dist/site
docker build -f apps/docs/Dockerfile -o apps/docs/dist/site .
```

The first line keeps the folder readable for the web server. A folder that Docker creates itself is closed to everyone but its owner.

It writes into the folder and never replaces it, so a running web server keeps its mount. A page that was removed or renamed stays there until you empty the folder first: `find apps/docs/dist/site -mindepth 1 -delete`.

## Serve it

`/quickstart` is the file `quickstart.html`, and an unknown address gets `404.html` with status 404. Every page also exists as Markdown for AI agents (`/quickstart.md`), and `llms.txt` lists them. There is no inline code and nothing from another origin, so the server can send a policy that allows only its own files.
