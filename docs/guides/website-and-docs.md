# Serve a website and docs beside Kronaut

Optional. Use it when the server that runs Kronaut should also serve a static website on your bare domain and docs on `docs.`. Finish [Self-hosting](self-hosting.md) first; this guide adds one container to that stack. A Kronaut without a website needs none of it.

Replace `example.com` with your own domain throughout.

| Address | What answers | Service URL in the tunnel | Cloudflare Access |
|---|---|---|---|
| `example.com` | the website | `http://sites:8080` | no |
| `www.example.com` | a redirect to `example.com` | `http://sites:8080` | no |
| `docs.example.com` | the docs | `http://sites:8080` | no |
| `app.example.com` | Kronaut | `http://app:3000` | yes, as in [Self-hosting §3](self-hosting.md#access) |
| `media.example.com` | media files for the networks | `http://media:3000` | no |

Give the app a first-level host such as `app.example.com`, not the bare domain: signed publishing needs one ([ADR-0096](../adr/0096-signed-publishing.md)), and moving the app later ends its sign-in passkeys.

## Set it up

1. **Turn it on:** in `infra/compose/.env`, uncomment `COMPOSE_FILE=compose.yaml:compose.sites.yaml`. Every `docker compose` command then includes the `sites` container. With this line set, Docker no longer reads a `compose.override.yaml` by itself; add it to the end of the list if you use one.
2. **Folders:** `KRONAUT_SITE_DIR` and `KRONAUT_DOCS_DIR` name the folders of finished files, with `index.html` and `404.html` at the top of each. Both must exist, or the start fails with `bind source path does not exist`. Until you have docs, leave the docs folder as it is and don't add the `docs` route.
3. **Start:** `docker compose up -d`. `docker compose ps` shows `sites` as `(healthy)`.
4. **Routes:** in the tunnel's **Routes** tab, select **Add route > Published application** for each `sites` address in the table. For the bare domain, leave the subdomain empty. If Cloudflare reports that a DNS record already exists, delete the old record for that name first, once you are sure nothing else uses it.
5. **Check:** open each address in a private window. Only the app's address asks for the Access login.

## What the container does

- It serves files and nothing else: no secrets, no database, no way out to the internet. It shares a network only with `cloudflared`.
- The folders are mounted read-only, so changed files are live as soon as they are in the folder, for example after a `git pull`. After a change to `infra/compose/sites/nginx.conf`, run `docker compose restart sites`.
- `/guide` answers with `guide.html` or the `guide/` folder. An unknown address gets the folder's `404.html`. The top-level `README.md` and files whose name starts with a dot are never served.
- Browsers keep `/img/` and `/vid/` for a week and `.woff2` fonts for a year, so give a changed one a new name. Everything else is checked again on each visit.
- The security policy allows only files from the same host: no inline scripts or styles, no third-party assets and no forms. A site that needs more changes `Content-Security-Policy` in `nginx.conf`.
