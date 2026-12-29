# Serve a website and docs beside Kronaut

Optional. Use it when the server that runs Kronaut should also serve a static website on your bare domain and docs on `docs.`. Finish [Self-hosting](self-hosting.md) first; this guide adds one container to that stack. A Kronaut without a website needs none of it.

Replace `example.com` with your own domain throughout.

| Address | What answers | Service URL in the tunnel | Cloudflare Access |
|---|---|---|---|
| `example.com` | the website | `http://sites:8080` | no |
| `www.example.com` | a redirect to `example.com` | `http://sites:8080` | no |
| `docs.example.com` | the docs | `http://sites:8080` | no |
| `kronaut.example.com` | Kronaut | `http://app:3000` | yes, as in [Self-hosting §3](self-hosting.md#access) |
| `media.example.com` | media files for the networks | `http://media:3000`, or no route with [direct media](self-hosting.md#direct-media) | no |

Keep the app's host from Self-hosting. On a new install, any name directly under your domain works, such as `app.example.com`, but not the bare domain: signed publishing will need a host of its own ([ADR-0096](../adr/0096-signed-publishing.md)), and moving the app later ends its sign-in passkeys ([ADR-0098](../adr/0098-second-factor-sign-in.md)).

## Set it up

1. **Folders:** put the finished files of each site in a folder, with `index.html` and `404.html` at its top, and name the folders in `infra/compose/.env` as `KRONAUT_SITE_DIR` and `KRONAUT_DOCS_DIR`. Both are required. Every user must be able to read them (folders `755`, files `644`), because the container runs as a user of its own; otherwise the site answers 404. Keep your files outside the repository, because `site/` in it is the Kronaut project's own page. Do this first: when a folder is missing, `docker compose up -d` stops with `bind source path does not exist` and starts nothing new. Until you have docs, give both the website's folder and don't add the `docs` route.
2. **Turn it on:** in `infra/compose/.env`, uncomment `COMPOSE_FILE=compose.yaml:compose.sites.yaml`, or add the line if your `.env` is older. If the line is already there, add `:compose.sites.yaml` to its end. Every `docker compose` command then includes the `sites` container. With this line set, Docker no longer reads a `compose.override.yaml` by itself; add it to the end of the list if you use one.
3. **Start:** `docker compose up -d`. `docker compose ps` shows `sites` as `(healthy)`.
4. **Routes:** in the tunnel's **Routes** tab, select **Add route > Published application** for each `sites` address in the table. For the bare domain, leave the subdomain empty. If Cloudflare reports that a DNS record already exists, delete the old record for that name first, once you are sure nothing else uses it. Then turn on **SSL/TLS > Edge Certificates > Always Use HTTPS** for the domain ([Cloudflare's page](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/)), so that no visit stays on plain HTTP.
5. **Check:** open each address in a private window. Only the app's address asks for the Access login.

### Kronaut's own website and docs

The Kronaut project serves its own two sites from a clone of this repository, so there `KRONAUT_SITE_DIR=../../site` and `KRONAUT_DOCS_DIR=../../apps/docs/dist/site`. The website needs no build. Build the docs at the repository root before the first start, and again after each `git pull` that changes them:

```sh
mkdir -p apps/docs/dist/site && chmod 755 apps/docs/dist/site
docker build -f apps/docs/Dockerfile -o apps/docs/dist/site .
```

The first line matters: a folder that Docker creates itself is closed to everyone but its owner, and the docs would answer 404.

A page that was removed or renamed stays in the folder. To clear it, run `find apps/docs/dist/site -mindepth 1 -delete` after a build that worked, then the same build again, which takes only seconds. More in the [docs app's README](../../apps/docs/README.md).

## What the container does

- It serves files and nothing else: no secrets, no database, no way out to the internet. It shares a network only with `cloudflared`. The [firewall step](self-hosting.md#firewall-recommended) keeps it away from the server's own services too.
- The folders are mounted read-only, so changed files are live as soon as they are in the folder. Change the files inside the folder; if you delete or replace the folder itself, run `docker compose restart sites`, or that site answers 404. After a change to `infra/compose/sites/nginx.conf`, run `docker compose restart sites`.
- `/guide` answers with `guide.html` or the `guide/` folder. An unknown address gets the folder's `404.html`. The top-level `README.md` and files whose name starts with a dot are never served.
- Files leave the container uncompressed. Cloudflare compresses text for visitors.
- Browsers keep `/img/` and `/vid/` for a week and `.woff2` fonts for a year, so give a changed one a new name. Everything else is checked again on each visit.
- The security policy allows scripts, styles, images, media, fonts and requests from the same host only: no inline scripts or styles, no third-party assets and no forms. A site that needs more changes `Content-Security-Policy` in `nginx.conf`.
