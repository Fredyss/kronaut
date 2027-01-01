# Self-hosting Kronaut

From an empty server to a running Kronaut; [Connect an agent](connect-an-agent.md) takes it from there. Follow the sections in order. The stack runs six containers: `app` (`--role=all`), `broker` (`--role=broker`, which will hold the channel tokens), `media` (`--role=media`), `postgres`, `cloudflared` and `backup` (nightly archives). Two one-shot containers run beside them: `migrate`, and `cli` for operator commands. Nothing publishes a port, and Cloudflare Tunnel is the only way in, unless you turn on [direct media](#direct-media), which publishes the media files alone.

Replace `example.com` with your own domain throughout.

To serve a website and docs from the same server, read [Website and docs](website-and-docs.md) before you choose the app's hostname.

## 1. Requirements

- A Linux host (amd64 or arm64) with Docker Engine and Docker Compose v2 or later ([install Docker Engine](https://docs.docker.com/engine/install/), which includes Compose). Run the commands as a user in the `docker` group: `sudo usermod -aG docker "$USER"`, then sign out and in again. `docker compose version` and `docker ps` must both work without `sudo`.
- `sudo` for a few steps on files that belong to the container users: backing up `secrets/`, copying archives and importing one.
- A domain on Cloudflare. The free plan is enough, and so is Cloudflare One (Zero Trust) on its free tier.
- About 1.5 GB of free RAM: the stack idles at about 400 MB, and converting a video takes up to about 600 MB on top (a 4K source). The app container is capped at 1 GB.
- About 10 GB of free disk for the image build, plus room for your media and backups. The backups take about as much again as your media, plus what was deleted in the last 5 weeks and 11 copies of the database.
- `git`, `openssl` and a POSIX `sh` on the host.

### Firewall (recommended)

Kronaut needs no incoming port, apart from 80 and 443 with [direct media](#direct-media), so close everything except your SSH access. Also stop containers from reaching services that run on the server itself, such as SSH: Docker's internal networks cut a container off from the internet, not from the host. With `ufw`, on Debian or Ubuntu:

```sh
sudo ufw default deny incoming
sudo ufw allow 22/tcp   # your SSH port
sudo ufw prepend deny in from 172.16.0.0/12
sudo ufw prepend deny in from 192.168.0.0/16
sudo ufw enable
```

- The two ranges are the ones Docker takes its networks from by default. If you reach the server from an address in one of them, for example over a home network or a VPN, leave that line out or you lock yourself out. Keep your SSH session open and try a second one before you close it.
- If something else on the server serves visitors, allow its ports too, for example `sudo ufw allow 443/tcp`. If one of its containers must reach a service on the host, add that exception after the two deny lines, so that it ends up above them: `sudo ufw prepend allow in from <container subnet> to any port <port> proto tcp`.
- `ufw` does not filter ports that Docker publishes. Kronaut publishes none, or only 80 and 443 with direct media. If `docker ps` shows a port on `0.0.0.0` for another container, bind it to `127.0.0.1` in that stack or block it in your provider's firewall.
- Check with `sudo ufw status numbered`: the two `DENY` lines come before the `ALLOW` lines, except for an exception you added for a container.

## 2. Install

```sh
git clone https://github.com/Fredyss/kronaut.git kronaut
cd kronaut/infra/compose
sh init-secrets.sh
cp .env.example .env
```

- **`init-secrets.sh`:**
  - Writes every missing file in `secrets/` at the repository root and never overwrites an existing one. It creates the Postgres superuser, app login, operator login and broker login passwords, the matching database URLs, `instance_id`, `kronaut_secret`, the first KEK (`kek_1`), the first [media key](#media-key) (`media_keys/1`) and an empty `backup_recipient`.
  - Then sets each file to mode `0400`, owned by the one container user that reads it. Files named `postgres_*` go to uid 70 (the Postgres image), and all others go to uid 65532 (the Kronaut and cloudflared images). On Linux the script does this through a short-lived `alpine` container, so you don't need `sudo`. On macOS it only sets the mode.
  - On Linux it also creates `data/backups` at the repository root and gives it to uid 65532, because the `backup` and `cli` containers write there.
  - Afterwards you can no longer read or overwrite the files in `secrets/` as your own user. That is intended. To replace one, delete it with `rm -f`, write it again and rerun the script.
  - Rerunning the script is safe. It fixes the owner and mode of files you added by hand, such as the tunnel token.
- **`.env`:** set `KRONAUT_PUBLIC_URL` and `KRONAUT_MEDIA_URL` now, and put your email in `KRONAUT_INSTANCE_ADMINS`, which opens the setup guides that [§5](#5-provider-apps) needs. The two Access values come from step 3.
- **Changing `.env` later:** run `docker compose up -d` afterwards. `docker compose restart` keeps the old values.
- **Back up `secrets/` and `.env` somewhere safe,** once you have finished step 3. The KEKs, the media keys and `kronaut_secret` are not part of any backup archive (see [Operations](../architecture/11-operations.md)). Without the media keys no photo or video opens any more, neither on the server nor from a backup. Keep `instance_id` too: a database that starts under a new one counts as restored, so everyone signs in again, review links end, agents and webhooks wait for a confirmation, and nothing is published until you run `kronaut release`. Reading them on Linux takes `sudo`, because they belong to the container users:

  ```sh
  (umask 077; sudo tar -C ../.. -cz secrets infra/compose/.env > ~/kronaut-secrets-$(date +%Y%m%d-%H%M).tgz)
  ```

  Move that file off the server and delete it here. Anyone who has it can read your channel tokens and, with the stored files, every photo and video. Keep it apart from your backups, or whoever finds both can open everything. Make a new copy after every new key, and keep the older copies: the date in the name keeps them apart.

Run every command below from `infra/compose`, unless it says otherwise.

### Backup key

Without this key the nightly backup makes no archive and logs an error instead.

1. On another machine, install [age](https://github.com/FiloSottile/age#installation) and run `age-keygen -o kronaut-identity.txt`. Keep that file there, somewhere safe: it is the only thing that opens the archives, and the server never needs it except during an import.
2. The command prints a public key that starts with `age1`. Put it on the server and fix its owner:

   ```sh
   rm -f ../../secrets/backup_recipient
   (umask 077; echo 'age1…' > ../../secrets/backup_recipient)
   sh init-secrets.sh
   ```

   If the stack is already running, restart the service afterwards: `docker compose restart backup`.

## 3. Cloudflare

These are the dashboard names as of 2026-10-24. Sources:

- [Create a remotely-managed tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/)
- [Tunnel run parameters](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/cloudflared-parameters/run-parameters/), for `--token-file`, which needs cloudflared 2025.4.0 or later
- [Self-hosted public application](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/)
- [Validate JWTs](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
- [Getting started FAQ](https://developers.cloudflare.com/cloudflare-one/faq/getting-started-faq/), for the team domain

### Tunnel

1. Go to **Networking > Tunnels**, select **Create a tunnel** and give it a name.
2. The next page shows an install command that contains the tunnel token, the long string after `--token`. Copy only the token. Don't run the command, because the `cloudflared` container is the connector.
3. From `infra/compose`, save the token and fix its owner:

   ```sh
   rm -f ../../secrets/cloudflared_token
   (umask 077; cat > ../../secrets/cloudflared_token)   # paste the token, press Enter, then Ctrl-D
   sh init-secrets.sh
   ```

4. Open the tunnel's **Routes** tab and select **Add route > Published application** twice:

   | Subdomain | Domain | Service URL |
   |---|---|---|
   | `kronaut` | `example.com` | `http://app:3000` |
   | `media` | `example.com` | `http://media:3000` |

5. Let nothing in front of `media.example.com` add `X-Frame-Options` or a `frame-ancestors` policy to its answers. "Download" fetches a file in a hidden frame, and Safari's engine refuses it with such a header. In Cloudflare, leave **Add security headers** off under **Rules > Settings > Managed Transforms**, because it adds that header ([Cloudflare's page](https://developers.cloudflare.com/rules/transform/managed-transforms/reference/), checked 2026-12-30).

### Direct media

Cloudflare's Free, Pro and Business plans don't allow video through their network without one of its paid services ([Cloudflare's page](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/delivering-videos-with-cloudflare/), checked 2026-12-27). If you publish video, let `media.example.com` reach your server directly. The app stays behind the tunnel and Access. The cost: anyone can look up your server's address, and ports 80 and 443 are open, so nothing else on the server may use them.

1. **DNS:** delete the `media` route from the tunnel, and its DNS record if one is left. Under **DNS > Records**, add an `A` record `media` with your server's IPv4 address and the proxy status **DNS only** (grey cloud).
2. **Firewall:** open TCP ports 80 and 443 in your provider's firewall, if it has one. `ufw` needs no rule, because Docker opens the ports it publishes.
3. **Turn it on:** in `.env`, set `COMPOSE_FILE=compose.yaml:compose.media.yaml`, with `:compose.sites.yaml` at the end if you also serve [a website and docs](website-and-docs.md). `KRONAUT_MEDIA_URL` must be `https://` and the domain name alone, without a port or path. On a server that already runs Kronaut, run `docker compose up -d`; on a new one, [step 4](#4-start) does it.
4. **Check, once Kronaut runs:** `curl -i https://media.example.com/m/x` answers 404 over HTTPS, without a certificate error. A 502 means that `media` isn't running; for anything else, read `docker compose logs media-tls`.

The `media-tls` container (Caddy) gets a certificate from Let's Encrypt or ZeroSSL by itself and renews it. It passes on only `GET` and `HEAD` requests for media files, whose links are signed and expire. It can reach the media container, but not the app or the database.

- **Limits:** at most 128 downloads run at the same time and the rest wait, so a burst of requests can't use up the server's memory. A download is cut off after 15 minutes, waiting included, so the largest video (300 MB) needs about 3 Mbit/s of upload speed for each network that fetches it at the same time. A flood, or many slow downloads at once, can still slow down or stop media while it lasts; the app is behind the tunnel and isn't on this address.
- **Your own `compose.override.yaml`:** Docker stops reading it by itself once `COMPOSE_FILE` is set. Add `:compose.override.yaml` at the end if you use one.
- **A proxy of your own in front:** the rule about frame headers in [Tunnel](#tunnel) holds for it too.
- **Turn it off:** take `compose.media.yaml` out of `COMPOSE_FILE`, run `docker compose up -d --remove-orphans`, delete the `A` record, add the `media` route from [Tunnel](#tunnel) back and close ports 80 and 443.

### Access

1. **App application:**
   - Go to **Zero Trust > Access controls > Applications**, select **Create new application**, then **Self-hosted and private**, then **Add public hostname** `kronaut.example.com`.
   - Attach an **Allow** policy that matches only you, for example your email address. Applications deny by default.
2. **OAuth bypass:**
   - Create a second self-hosted application for `kronaut.example.com/oauth/*` with a single **Bypass** policy (include: Everyone). Add `kronaut.example.com/v1/meta/*` as a second path of the same application, for Meta's data deletion and deauthorize callbacks.
   - Providers fetch these public documents server-to-server, for example the Bluesky client metadata, so they can't log in to Access.
   - Bypass requests are not logged by Access. Kronaut only skips the Access check for `GET /oauth/<provider>/<name>` and the three Meta callback routes.
3. **No Access application on `media.example.com`.** Providers fetch media directly, and signed URLs protect the files.
4. **AUD tag:** in **Applications**, select **Configure** on the app application (the first one). Under **Additional settings**, copy the **Application Audience (AUD) Tag** into `ACCESS_AUD` in `.env`.
5. **Team domain:** under **Zero Trust > Settings**, copy `<team>.cloudflareaccess.com` into `ACCESS_TEAM_DOMAIN`.

With both set, the app also verifies the `Cf-Access-Jwt-Assertion` header on every request. The exceptions are `/healthz`, `/readyz`, `GET /oauth/*` and `/v1/meta/*`, plus the agent sign-in paths when `ACCESS_EXEMPT_AGENT_AUTH=true` ([Chat apps](#chat-apps-oauth-sign-in), [Security](../architecture/06-security.md)).

### Machine access (scripts and MCP clients)

Come back to this part after [step 4](#4-start): the API key comes from a running Kronaut.

A script or an MCP client can't log in to Access, so it sends a Cloudflare service token to pass Access and a Kronaut API key to authenticate. Checked against these pages on 2026-11-28:

- [Service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)
- [Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/), for the Service Auth action and its selectors
- [Application token](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/), for the claims of a service token assertion

Steps:

1. **Service token:** go to **Zero Trust > Access controls > Service credentials > Service Tokens** and select **Create Service Token**. Name it, pick a **Service Token Duration** and select **Generate token**. Copy the Client ID and the Client Secret; Access shows the secret only once.
2. **Policy:** add a policy with the action **Service Auth** and the include selector **Service Token** (that token) to the **app application**, the one whose AUD is in `ACCESS_AUD`. Keep your **Allow** policy next to it; Access evaluates Service Auth and Bypass policies first.
   - Don't create a separate Access application for `/v1/*` or the MCP path. It would have its own AUD, and Kronaut accepts only `ACCESS_AUD`, so every request through it gets 403.
3. **API key:** sign in and create one under **Settings → API keys** with the scopes the script needs. The key is shown once and starts with `kro_`.

Every request carries both Cloudflare headers and the key:

```sh
curl -sS https://kronaut.example.com/v1/workspaces/ws_…/posts/post_… \
  -H "CF-Access-Client-Id: $CF_ACCESS_CLIENT_ID" \
  -H "CF-Access-Client-Secret: $CF_ACCESS_CLIENT_SECRET" \
  -H "Authorization: Bearer $KRONAUT_API_KEY"
```

- **What the token grants:** nothing in Kronaut by itself. Cloudflare swaps it for an assertion whose identity is the token's Client ID (`common_name`, with no email), and Kronaut checks only its signature, issuer, audience and expiry. The API key decides what the request may do. Without a key the request is unauthenticated (401), and session-only routes, such as approving posts, connecting channels and changing the approval policy, answer 401 even with a key.
- **Agents:** [Connect an agent](connect-an-agent.md) walks from a first channel to a published post.
- **MCP:** the client URL is `https://kronaut.example.com/v1/workspaces/<ws_… id>/mcp`, with the same three headers. The host must be the host of `KRONAUT_PUBLIC_URL`; a LAN address, a Tailscale name or `localhost` gets 403, and a proxy must pass the public `Host` on ([ADR-0072](../adr/0072-mcp-transport-and-auth.md)).
- **Results on a local machine:** webhook endpoints must be `https` URLs on port 443 with a public address, so a laptop or a LAN host can't receive them. Poll `GET /v1/workspaces/<ws_… id>/posts/<post id>` instead.
- **Keep both secrets out of scripts:** read them from the environment or a secret store, and rotate the service token before its duration ends.

### Chat apps (OAuth sign-in)

Chat apps such as ChatGPT sign in to MCP with OAuth from their own cloud and can't send a service token ([ADR-0088](../adr/0088-oauth-sign-in-for-mcp-clients.md)). The app sends you to `/agent-auth/authorize`, where a workspace owner or admin picks what it may do and allows it; **Settings → API keys → Connected agents** lists and revokes connected apps. An app identified by an HTTPS URL is read from its own site on port 443, so the server needs outbound HTTPS for it.

1. **Setting:** set `ACCESS_EXEMPT_AGENT_AUTH=true` in `.env`. Kronaut then skips its own Access check for:
   - `POST /v1/agent-auth/token`, `/v1/agent-auth/register` and `/v1/agent-auth/revoke`;
   - `GET /.well-known/oauth-authorization-server` and `GET /.well-known/oauth-protected-resource/v1/workspaces/<id>/mcp`;
   - `POST /v1/workspaces/<id>/mcp` from a request that carries no Access assertion.
2. **Bypass application:** add these paths to a **Bypass** application, like the OAuth bypass above: `kronaut.example.com/v1/agent-auth/*`, `kronaut.example.com/.well-known/*` and `kronaut.example.com/v1/workspaces/*/mcp`.
3. **What protects them then:** the OAuth token or API key alone. The consent page `/agent-auth/authorize`, Connected agents and every other route stay behind Access, so the person allowing an app signs in to Access first.

With the setting off, an instance behind Access keeps today's behaviour, and chat apps can't connect.

## 4. Start

Run the commands in this section from `infra/compose`.

```sh
docker compose build
docker compose up -d
docker compose ps
```

- **Build first:** the first build compiles ffmpeg and takes several minutes. All Kronaut containers share the one image it makes, so on a new server `up` before `build` reports `pull access denied for kronaut`.
- **Startup order:** `migrate` applies the schema and exits with 0, then `app` starts, then `cloudflared` starts once `app` is healthy. In `docker compose ps`, `app` and `media` show `(healthy)`.
- **Health from inside the network:**

  ```sh
  docker compose exec app /nodejs/bin/node -e "require('node:http').get('http://127.0.0.1:3000/readyz', (r) => console.log(r.statusCode))"
  ```

  From outside, `https://kronaut.example.com/` asks for the Access login.
- **Create the owner:**

  ```sh
  docker compose run --rm cli kronaut user create --owner --email you@example.com --name "Your Name" --workspace "My workspace" --timezone Europe/Bratislava
  ```

  It prints a one-time link (`<KRONAUT_PUBLIC_URL>/reset-password#token=…`) that is valid for 15 minutes; open it to set your password. With [email set up](#notification-email-optional), Kronaut also mails the new person a link of their own, valid for 3 days, so you don't have to send them the printed one. Add `--locale sk` or `--locale cs` for a Slovak or Czech account and email. An address in `KRONAUT_INSTANCE_ADMINS`, such as your own, gets no link by email. Before you add someone's address there, wait until they have set their password: a link they were already sent keeps working. Kronaut then offers a second step for signing in, which keeps a stolen password from opening your account: a passkey (a fingerprint, a face or the PIN of your device) or an authenticator app. Passkeys need HTTPS and a host name in `KRONAUT_PUBLIC_URL`, or `localhost`. You can also do it later under Settings → Account: the link for it comes by email or, without email, from `docker compose run --rm cli kronaut user second-factor-link <email>`. `docker compose run --rm cli kronaut user reset-password <email>` prints a new password link, and mails one too if that person is new and has no password yet. If someone loses their passkeys, authenticator app and recovery codes, `docker compose run --rm cli kronaut user clear-second-factor <email>` removes them all and prints a link to set up a new one ([Operations](../architecture/11-operations.md)).
- **Let people sign up by themselves (optional):** put `ACCESS_SIGN_UP=true` in `.env` and run `docker compose up -d`. Then you only add a person's address to the Access application's Allow policy. They open Kronaut, pass Access, name their workspace and choose a password. Everyone the policy lets in can do this, so keep it to people you want to have an account. Each gets a workspace of their own and can't see yours. Use Access's **One-time PIN**, or an identity provider that checks its users' addresses, because Kronaut trusts the address Access names. An address in `KRONAUT_INSTANCE_ADMINS` still needs the command above.
- **Instance health page:** put your email in `KRONAUT_INSTANCE_ADMINS` in `.env` if you left it empty in step 2, and run `docker compose up -d`. Settings → System then shows the publishing SLOs, background jobs, provider incidents, API version sunsets, and how many stored files are damaged, and Settings → Networks shows each network's state and setup guide. Both are off while the variable is empty.
- **Source code link (needed once you change Kronaut):** Settings shows every signed-in user a **Source code** link. It points at the upstream repository. If you run a changed Kronaut for other people, AGPL-3.0 section 13 asks you to offer them the source of your version: publish it and set `KRONAUT_SOURCE_URL` in `.env` to its `https://` address, then run `docker compose up -d`.

### Notification email (optional)

Kronaut can email in-app notifications, such as approval requests, and the password link of a new account through your own SMTP server.

1. In `.env`, set `KRONAUT_SMTP_HOST`, `KRONAUT_SMTP_FROM` and, if the server needs a login, `KRONAUT_SMTP_USER`. The comments there explain the port and TLS settings.
2. With a login, put its password in the secret file:

   ```sh
   rm -f ../../secrets/smtp_password
   (umask 077; cat > ../../secrets/smtp_password)   # paste the password, press Enter, then Ctrl-D
   sh init-secrets.sh
   ```

3. Apply both: `docker compose up -d --force-recreate app`.

## 5. Provider apps

Each network needs an app in its developer console before anyone can connect a channel. Open **Settings → Networks** and select a network: its guide has the console steps, this server's callback URL, the permissions Kronaut asks for, the caveats with the date they were checked, and the exact register command to copy. If Settings has no **Networks**, put your email in `KRONAUT_INSTANCE_ADMINS` first (section 4).

Registration stays on the command line, so secrets never pass through the browser. Export the secret in the environment variable the command names, then run it from `infra/compose`; commands that read stdin need `-T`:

```sh
printf '%s' "$INSTAGRAM_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register instagram --client-id <instagram app id>
printf '%s' "$THREADS_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register threads --client-id <threads app id>
printf '%s' "$META_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register facebook --client-id <meta app id>
printf '%s' "$LINKEDIN_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register linkedin --client-id <linkedin client id>
printf '%s' "$GOOGLE_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register youtube --client-id <google client id>
printf '%s' "$TIKTOK_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register tiktok --client-id <tiktok client key>
printf '%s' "$PINTEREST_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register pinterest --client-id <pinterest app id>
printf '%s' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register x_com --client-id <x oauth 2.0 client id>
printf '%s' "$DISCORD_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register discord --client-id <discord client id>
printf '%s\n%s\n' "$DISCORD_CLIENT_SECRET" "$DISCORD_BOT_TOKEN" | docker compose run --rm -T cli kronaut provider-app register discord_bot --client-id <discord client id>
docker compose run --rm cli kronaut provider-app register bluesky
```

**Wrong or expired secret:** `register` refuses while an app is registered, so replace the secret instead. The command takes the same secrets on stdin and also brings back an app that Settings → Networks shows as **Needs fixing**. The network's page has the line to copy, for example:

```sh
printf '%s' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app replace-secret x_com
```

Bluesky has no secret. If Settings → Networks shows **Setup not finished** or **Needs fixing** for it, run its `register` command again. Then check that `<KRONAUT_PUBLIC_URL>/oauth/bluesky/oauth-client-metadata.json` opens from the internet without signing in; it answers 404 while the app needs fixing. The command works while `KRONAUT_PUBLIC_URL` is still the address the app was registered with.

**Wrong app ID, or a new address for Bluesky:** remove the app, then run its `register` command again:

```sh
docker compose run --rm cli kronaut provider-app remove instagram
```

It refuses while a channel belongs to the app, also a disconnected one, because the network ties a channel's sign-in to the app ID. With a wrong ID nobody could connect, so that doesn't get in the way. A Bluesky app that has channels can't move to a new address yet, so settle on `KRONAUT_PUBLIC_URL` before you connect them.

If a network has two apps on this server and it isn't clear which one you mean, `replace-secret` and `remove` refuse and list them. Add `--client-id <id>` to name one. An app that needs fixing can't come back beside an active one, because nobody could connect with two. If the active app is the wrong one, remove it and replace the secret then. If it is the right one, connect the other app's channels again; the new connection uses the active app. Some networks, such as LinkedIn and TikTok, give each app its own ID for an account. There you get a new channel, so move the scheduled posts to it.

Bluesky needs no developer app, but `KRONAUT_PUBLIC_URL` must be public HTTPS with no port number. `register` also creates the key it signs in with; the commands to change that key are in [Operations](../architecture/11-operations.md). The sections below cover what each network does once connected.

**Next:** with one network registered, continue with [Connect an agent](connect-an-agent.md): connect a channel, create an API key and let the agent write its first post.

### Meta analytics

Kronaut reads post insights from Instagram, Threads and Facebook. Every Meta connect requests `instagram_business_manage_insights`, `threads_manage_insights` or `read_insights`, so add them to your Meta app's use cases before you upgrade; otherwise Meta's login dialog may reject the connect. Channels connected earlier keep working and show "Reconnect to add insights" until you reconnect them. Each network's guide under Settings → Networks lists the full permissions.

### Facebook Pages

Kronaut connects Facebook Pages, not personal profiles. One login can add several Pages: Meta's login dialog asks which Pages to share, and each ticked Page you can create content on becomes its own channel.

- **Access:** people with a role on the app can connect the Pages they manage without App Review; anyone else needs Advanced Access (App Review plus Business Verification).
- **Reconnecting:** to add a Page you left out, connect Facebook again and tick it. Pages you untick keep their channel until their token stops working.

### LinkedIn

Kronaut posts to a member's personal LinkedIn profile, not to a LinkedIn Page. Each member connects their own profile. It needs no partner approval.

- **Posts:** text, 1 image, 2–20 JPEG or PNG images of up to 8 MB, with optional alt text, or one video.
- **Reconnecting:** LinkedIn gives these apps no refresh tokens, so every connection lasts 60 days. Kronaut sends an expiring notice 7 days ahead; the member then connects the same profile again with **Add channel**, or with **Reconnect** once it has ended.
- **Unconfirmed posts:** Kronaut can't read LinkedIn posts back. If LinkedIn's answer to a send gets lost, the post is marked unconfirmed rather than sent twice; check the profile before sending it again.

### YouTube

Kronaut uploads videos to the YouTube channels of the Google account that connects. Each upload needs a title.

- **Testing vs production:** publish the app; in Testing, Google's refresh tokens die after 7 days and every channel has to reconnect. For your own use, the unverified-app warning at sign-in is expected.
- **Quota:** a Cloud project gets 100 uploads a day, shared by every channel of the install. It resets at midnight Pacific time.

### Pinterest

Kronaut publishes Pins to the boards of the Pinterest account that connects: one JPEG or PNG image of up to 8 MB, a carousel of 2–5 images, or one video. Each post needs a board.

- **Trial access:** a new app starts on Trial, where every Pin it creates is visible only to you. Apply for Standard access (Pinterest asks for a screen recording of the connect flow) before you publish for real.
- **Business accounts:** for apps registered on or after 2026-09-14, Pinterest may refuse personal (non-business) accounts unless it has authorized the app; such a connect or post fails with "business account required".
- **Boards:** the composer offers the account's public boards as they were at connect. After you create a board on Pinterest, reconnect the channel to see it.
- **Pinterest's rules:** the developer guidelines require that a person choose each scheduled Pin. Kronaut enforces it: an RSS feed that adds items to the queue, the evergreen refill and a repeating post can't use a Pinterest channel. An RSS feed that saves items as drafts and a CSV import still can, because you schedule each draft and confirm each import yourself.
- **Unconfirmed posts:** if Pinterest's answer to a send gets lost, Kronaut looks for the Pin on the board; if it can't tell, the post is marked unconfirmed rather than sent twice.

### X

Kronaut posts to the X account that connects: text, up to 4 JPEG, PNG or WebP images (5 MB each, with alt text) or one video of up to 15 minutes, and reply chains. GIFs aren't supported yet.

- **Scopes:** if the person who connects removes one of the permissions Kronaut asks for, the connect fails.
- **Credits:** the X API is paid per use. Buy credits in the developer console before you publish: a post costs $0.015, or $0.20 when it contains a link (checked 2026-11-23). The composer shows the cost of each X destination before you schedule. When the balance reaches zero, X blocks every request: each X post fails and says so. Buy credits, then send the failed posts again.
- **Your own app per workspace:** X bills the app's owner for every post. Instead of (or besides) the server app, a workspace owner or admin can register the workspace's own X app under **Settings → Own apps**, which shows the callback URL to enter, or through the API (`/v1/workspaces/<id>/provider-apps`), with the same callback URL; that workspace's new connects then use it and its credits. Without one, the workspace falls back to the server app.
- **Unconfirmed posts:** if X's answer to a send gets lost, Kronaut looks for the post among the account's newest posts; if it can't tell, the post is marked unconfirmed rather than sent twice.

### Discord

Kronaut posts to Discord server channels through a webhook. The person who connects picks a server and a text channel in Discord's dialog, and each channel becomes its own Kronaut channel. No bot is needed.

- **Posts:** text up to 2,000 characters and up to 10 JPEG, PNG, WebP or MP4 files of up to 20 MiB each, 25 MiB together. Forum and media channels aren't supported.
- **Disconnecting** deletes Kronaut's webhook from the channel. Connecting the same channel again creates a new webhook; delete the old one under the channel's Integrations settings if it is still listed.
- **Unconfirmed posts:** if Discord's answer to a send gets lost, the post is marked unconfirmed rather than sent twice; check the channel before sending it again.

### Discord (bot)

"Discord (bot)" posts as one Kronaut bot instead of a webhook per channel. The person who connects adds the bot to a server in Discord's dialog, then ticks the channels Kronaut should post to. Every workspace on your install uses the same bot.

- **Bot token:** treat it like a password: anyone with it can post as your bot everywhere it is.
- **Permissions:** the bot asks for View Channel, Send Messages, Embed Links, Attach Files, Read Message History and Mention Everyone. A channel whose permission overrides take one of these away fails with a note saying which one is missing.
- **Posts:** the same as the webhook: text up to 2,000 characters and up to 10 files. Text and announcement channels only.
- **Unconfirmed posts:** after a lost answer, Kronaut reads the channel's recent messages to find the bot's post before it gives up and marks it unconfirmed.
- **Disconnecting** stops Kronaut posting to that channel. The bot stays in the server until a server admin removes it under Server Settings → Integrations.

### Telegram

Telegram has no server app. Each workspace brings its own bot: an owner or admin creates it with @BotFather and pastes its token under **Settings → Own apps**, where the steps are shown. Then anyone who can connect channels adds a channel by its `@username`, once the bot is an admin there with the right to post messages.

- **Bot token:** treat it like a password: anyone with it can post as the bot in every channel it administers.
- **Posts:** text up to 4,096 characters, or one photo, one video or an album of up to 10 with a 1,024-character caption. JPEG or PNG photos up to 8 MiB. Videos go as the MP4 that Kronaut converts each upload into, up to 50 MB after conversion; the whole send is up to 50 MB too. Channels only, not groups.
- **Upload time:** a media send uploads everything in one request and may run up to about 8 minutes on a slow uplink (Kronaut allows 1 Mbit/s).
- **Unconfirmed posts:** Kronaut can't read a channel back. If Telegram's answer to a send gets lost, the post is marked unconfirmed rather than sent twice; check the channel before sending it again. **Restarting or upgrading Kronaut while a Telegram media upload is running** cuts it off after 30 s and also ends the post unconfirmed, so upgrade when no large Telegram post is due.
- **Disconnecting** stops Kronaut posting to that channel. Remove the bot from the channel in Telegram, or revoke its token with @BotFather.

## 6. Backups, upgrades and logs

Run the commands in this section from `infra/compose`. The `backup` service starts with the stack and makes an encrypted archive every night, once the [Backup key](#backup-key) is set.

- **Another backup directory:** `init-secrets.sh` prepares only the default, `data/backups`. If you point `KRONAUT_BACKUP_DIR` in `.env` elsewhere, create that directory and give it to the container user: `sudo chown 65532:65532 <directory>`. A path that doesn't exist yet would be created by Docker as root, and every backup would fail with `EACCES`. Give each Kronaut a directory of its own: two that share one remove each other's backups. If you change the directory later, first pause your copy to another place ([below](#6-backups-upgrades-and-logs)), because a sync with `--delete` from the emptied directory deletes everything there. Then stop `backup` (`docker compose stop backup`), move everything from the old directory, `media-copies/` included, and run `docker compose up -d`. Point the copy at the new directory before you turn it on again.
- **Nightly backup:** runs at `KRONAUT_BACKUP_TIME` (default `03:30`) in `KRONAUT_BACKUP_TIMEZONE` (default `UTC`), both set in `.env`. At startup it runs one at once if the newest archive is older than 24 h. It keeps one archive for each of the last 7 days plus one from each of the 4 weeks before them, about a month back, and deletes the rest. The archives hold the database; each photo and video lies once in `data/backups/media-copies/`, encrypted, and goes when no kept archive needs it. Work folders left by an interrupted backup (`.kronaut-export-*`) are removed too. Other files in `data/backups/` are left alone.
- **Check the last run:**

  ```sh
  cat ../../data/backups/last-backup.json
  docker compose logs backup
  ```

  `{"ok":true,"at":"…","file":"kronaut-….age"}` means the last attempt worked; `"ok":false` carries an `error`. With a `file` beside it, the backup was made, but the copies of some photos or videos may be damaged; the log names them. A failed run is retried after 1 h, at most twice.
  - **To keep one backup for longer,** use `kronaut export` (below). An archive you rename or move away keeps its database, but its photos and videos go once no archive here lists them.
  - If the log says `a stored media file has other bytes than at the last backup`, the photo or video on the server is damaged. Older backups still hold it whole for up to 5 weeks, so upload it again or restore from one of them before then.
  - If the log counts media files that `were put back or uploaded again since the last backup, or are damaged`, and you put files back or uploaded them again, that is all it means. Otherwise some of them may be damaged: Kronaut looks at every file within a week and then counts the damaged ones in **Settings → System**.
  - If the log says `a stored media file is damaged; this backup lists its older copy`, Kronaut knows of the damage already, and each new backup keeps the copy from before. Upload the photo or video again, or put the whole file back: the backups take it once Kronaut has looked at it, which it does each day.
  - If the log says `a kept backup has a date in the future`, the server's clock was once ahead. That backup would stay until its date, together with the photos and videos in it, and one from `kronaut export` or from before media had a folder of its own keeps every copy from being cleaned up. Check that the clock is right now, then delete the `kronaut-….age` files it names in `archives`, each with the `.media` file of the same name if there is one.
  - On the very first start the backup can run before `app` has finished starting. It then says `the instance has never started; start the server once, then export` and succeeds at the retry. To check the setup at once, make a manual backup: the path it prints, without an error, is the proof, since only the nightly service writes `last-backup.json`.
- **Manual backup:**

  ```sh
  docker compose run --rm cli kronaut backup run --dir /backup
  ```

  It prints the archive path and rotates like the nightly run. When some of the copies of photos and videos may be damaged, it prints an error with the name of the archive instead. If another backup or an import is running, it says so and stops. `docker compose run --rm cli kronaut export --out /backup/<file>.age` writes one file with everything in it, media included, and removes nothing. It is as large as all your media, so delete it when you no longer need it. If that command is cut off, delete the `<file>.age.partial` it left too, because no clean-up knows your name for it.
- **Copy the whole backup directory off the host,** at a time when no backup runs. `data/backups/` is lost with the host, so until you do this, a broken disk or someone who gets into the server takes your files and all backups at once. Sync everything in it together, for example from root's cron, since only uid 65532 and root can read it. An archive without `media-copies/` brings back no photo or video, and without the small `.media` file beside each archive the next backup after a restore copies all media again. Let the sync delete what is gone here (`rsync -a --delete`), or deleted files stay there for good. If the other place can keep versions of its own for a few days, turn that on, because such a sync also passes on a loss.
- **Import:** only into a fresh stack with the old `secrets/` restored. On a new server, clone the repository, go to `kronaut/infra/compose` and unpack the copy from step 2:

  ```sh
  sudo tar -C ../.. -xzf /path/to/kronaut-secrets-<date>.tgz
  sudo chown "$(id -u):$(id -g)" ../../secrets .env
  sh init-secrets.sh
  ```

  Take the newest copy of the secrets, also for an older backup, because every media key that isn't lost is in it.

  If the restored `.env` sets another `KRONAUT_BACKUP_DIR`, prepare that directory as above and use it instead of `../../data/backups` in the commands below.

  Then put the backup directory back, with `media-copies/` in it, and, briefly, the identity file, and import. An archive from `kronaut export`, or from before media had a folder of its own, needs no `media-copies/`.

  To try a restore while the original Kronaut keeps running, use another server: a second clone on the same one works on the containers and data of the original. Follow the steps of this section only up to the import:

  - **Import from a copy of the backup directory,** never from the one in use: a backup of another database doesn't notice the import and could remove photos and videos that it still needs. If the restored `.env` names the directory in use, set `KRONAUT_BACKUP_DIR` to the copy first.
  - **Stop after `kronaut import`.** If it ends without an error and names no missing media files, the backup is good. Leave out the second block of commands, because the trial has the same tunnel token and could get some of your visitors. Never run `kronaut release` there, although the import names it as a next step: scheduled posts would go out from both servers.
  - **Afterwards** run `docker compose down -v` on that server, never on the original: it deletes the restored database and files, which lie in Docker's volumes. Then delete the clone, the copy of the secrets, `kronaut-identity.txt` and the copy of the backups. Together they hold your secrets and all data.

  The commands, up to the import:

  ```sh
  sudo cp -a /path/to/backups/. ../../data/backups/
  sudo install -m 0600 /path/to/kronaut-identity.txt ../../data/backups/
  sudo chown -R 65532:65532 ../../data/backups
  docker compose build
  docker compose up -d postgres
  docker compose run --rm cli kronaut import /backup/<file>.age --identity /backup/kronaut-identity.txt
  ```

  - **If it says that media files are missing or damaged,** nothing has been restored yet: the log names each one with the reason: `ENOENT` means that it isn't there, `EACCES` that uid 65532 may not read it. Check that all of `media-copies/` is there and belongs to uid 65532, and run the import again. If those files are lost, add `--skip-damaged-media`, and it restores the rest.
  - **If it says that a media key is missing or that another one lies in its place,** nothing has been restored either: put the file it names from your copy of the secrets into `../../secrets/media_keys/` with `sudo`, rerun `sh init-secrets.sh` and run the import again. If the key is lost for good, add `--lost-media-key` with its number, once for each: everything but the photos and videos under it comes back. If the message says that a file doesn't hold a media key, and your copies of the secrets have no better one, delete that file first.
  - **If it says that copying media failed, that the restored database could not be read, or that the target isn't empty,** start over: `docker compose down -v` deletes the database and the files of this new stack, so never run it on the original server. If the message or the log names a reason, such as `ENOSPC` for a full disk, fix that first. Then go on from `docker compose up -d postgres`.

  Only when the import has ended without an error, and not in a trial:

  ```sh
  sudo rm ../../data/backups/kronaut-identity.txt
  docker compose up -d
  ```

  Then delete the files you uploaded for this from the server: `kronaut-identity.txt`, which opens every archive, and the copy of the secrets. Keep both in their safe place elsewhere.

  Everyone has to sign in again, and every review link has ended, because the backup can't know which ones you revoked later. Send your clients new links. Where a client had already approved a request that is still open, that approval no longer counts, and the same address can't approve the same request twice: whoever asked for the approval withdraws the request and asks again, and everyone approves again. For the same reason API keys, connected agents, standing approvals and webhooks are paused until an owner or admin confirms each one, and a workspace that has the files of its published videos deleted stops doing so until an owner or admin confirms that. The instance comes up in restore quarantine, so nothing is published yet. Then, in this order:

  1. Repeat what was deleted after the backup was made, because the backup brings it back:

     ```sh
     docker compose run --rm cli kronaut deletions list
     ```

     It names each workspace that is back and prints the commands to run, in order; put `docker compose run --rm cli` in front of each. A command only says what it would do until you add `--yes`. It also names each erased reviewer who is back, with their address and workspace: an owner or admin erases them again under **Settings → Review links**. If it says that the deletion log doesn't go back to the first deletion, add `--file /backup/deletions.jsonl`: that copy lies beside the archives, so copy it off the host with them and put it back into `data/backups/` first.
  2. Ask the owners and admins to open **Settings → API keys** and confirm what is still in use, and revoke the rest. A connected app may have to sign in again. Then **Settings → Webhooks**: confirm the endpoints still in use and delete the rest. If a receiver has a newer signing secret than the backup, rotate the secret before you confirm. Events wait for that and for the release in step 4. Where the files of published videos are deleted, look first which videos must stay and keep them in the media library, then confirm it under **Settings → Storage**: every video then waits the full number of days again.
  3. Review the posts that were due, and cancel those that had gone out already. If time zone rules changed since the backup, a post due within the next day can be among them. Posts that were being sent show up in the inbox after the release.
  4. Run `docker compose run --rm cli kronaut release`. After it, send again what had not gone out; nothing of it goes out by itself. What an RSS feed published since the backup comes in as drafts once, because it may have been posted already. An RSS post that was waiting for approval isn't scheduled by the approval any more: check whether it went out, then schedule it. If you release earlier, posts of a paused agent don't go out, and a person has to schedule them again. Its repeating and evergreen posts wait for the confirmation.
- **Other ways to put the database back,** such as a volume snapshot: keep `app` stopped, run `docker compose run --rm cli kronaut restore-complete`, and only then start the stack and go on as after an import.
- **Upgrade:** `git pull`, `sh init-secrets.sh`, `docker compose build`, then `docker compose up -d`. With [direct media](#direct-media), also run `docker compose restart media-tls`, because `up` doesn't notice a changed proxy configuration. The script adds the secret files a new version needs and keeps the ones you have. `migrate` runs automatically before the new `app` starts. The app is down until `migrate` has finished, and `migrate` may wait for a running backup, so don't upgrade around `KRONAUT_BACKUP_TIME`.
  - **From a version of December 2026 or older:** run `docker compose stop app` first, then upgrade as above. The upgrade writes down which posts have been sent and which may be live, so nothing may be sending meanwhile. It also moves the secrets of authenticator apps, and nobody can sign in with the old version while it runs. Everyone keeps their authenticator app. Posts due in those minutes go out afterwards.
  - **Going back after that upgrade** works only by [restoring](#6-backups-upgrades-and-logs) the backup from before it, because an older version doesn't know what was sent since and can't read the moved secrets. So check that last night's backup is there before you start, or make a fresh one.
  - **To the version that keeps each media file once in the backups:** before the upgrade, copy the newest archive out of the backup directory, best to another machine, because an older version can't import the new ones. In the backup directory it is usually gone after a week, and at once if you make a backup by hand on the same day. A sync with `--delete` then removes it from the other place too, so a synced copy isn't enough: keep this one outside the folder that the sync fills. It holds its photos and videos itself, so it needs no `media-copies/`. Delete that copy once you are sure you won't go back. Then check the free space: the first backup after the upgrade copies all media into `data/backups/media-copies/`, so it needs as much free space as your media, two copies of the database and up to 1 GiB more. Without it the backup changes nothing and says how much it needs, or stops with `ENOSPC` if not even the database fits. The archives from before stay importable and go within 5 weeks, and the space with them. If you do go back for good, delete `media-copies/` and every `kronaut-….media` in the backup directory once the last new archive is gone: the older version doesn't know them, so deleted files would stay there.
  - **To the version that encrypts the stored photos and videos:** first write everything into one archive, with `docker compose run --rm cli kronaut export --out /backup/before-encryption.age`. An older version can't open an encrypted file, so going back works only by [restoring](#6-backups-upgrades-and-logs) that archive. Don't rely on a nightly backup for this: the clean-up removes most of them after a week, and one made by hand as soon as another one follows on the same day. It leaves this file alone, so delete it once you are sure that you won't go back. It needs as much free space as your media. Then upgrade as above, and before `docker compose build` copy the secrets to the safe place again ([step 2](#2-install)), since `init-secrets.sh` made the media key.
    - After the start Kronaut encrypts the files from before, one after another, while everything keeps working. **Settings → System** says when it is done, and shows a file that turned out damaged on the way.
    - The backup then copies each photo and video once more, because an encrypted file has other bytes, and keeps the copies from before for about 5 weeks. So `data/backups/media-copies/` grows for that time by the size of your media. It makes a new copy only while as much space as all your media take stays free, so that your next uploads still fit. Otherwise it keeps the older copies, which hold the same photos and videos, and says so in its log.
  - If you run more than one `app` container, stop every old one before anyone adds a passkey. A version that knows no passkeys would still let that person's password alone confirm changes.
- **Moving to another address:** a passkey works only at the host it was made for, so a new host in `KRONAUT_PUBLIC_URL` ends every passkey. Before the move, have everyone check that they still have recovery codes. Afterwards they sign in with their password and an authenticator code or a recovery code, and `docker compose run --rm cli kronaut user second-factor-missing` lists who needs to set up a second factor again. Settings → Account shows the old passkeys as made for another address; remove them there, and then in the password manager.
- **Logs:** `docker compose logs -f app`, or `broker`, `media`, `migrate`, `backup`, `cloudflared`, `postgres`, and `media-tls` with direct media. Logs are JSON lines and never contain secrets.
- **Local database access (debugging only):** `postgres` sits on an internal network, so a published port also needs a second network. Create `compose.override.yaml` next to `compose.yaml`; compose picks it up automatically, unless `.env` sets `COMPOSE_FILE`: then add it there. When you are done, delete it and take it out of `COMPOSE_FILE`.

  ```yaml
  services:
    postgres:
      ports: ["127.0.0.1:5432:5432"]
      networks: [db, debug]
  networks:
    debug: {}
  ```

### Media key

Kronaut encrypts every stored photo, video, thumbnail and logo with a key that lies in `secrets/media_keys/`, one file for each version. So a copy of the media folder shows nothing without the secrets. The key doesn't stop someone who gets into the running server, because the secrets are there too. It doesn't cover the database either: for texts and names, use an encrypted disk.

- **Keep a copy of the secrets off the server** ([step 2](#2-install)), a new one after each new key. If the key is gone, all photos and videos are gone with it, on the server and in every backup. **Settings → System** says which version is in use.
- **A new version,** for example after somebody may have seen the secrets:

  ```sh
  sh init-secrets.sh --new-media-key
  ```

  Copy the secrets to the safe place, then run `docker compose restart app`. New files take the new key at once, and Kronaut moves the others to it by itself. The backup then copies each file once more when there is room, as after [the upgrade](#6-backups-upgrades-and-logs) that brought the first key. The older copies need the older key. Never delete the older versions: a kept backup, or a file that comes back, may need them, and Kronaut doesn't start without them.
- **If a key is lost for good,** the photos and videos under it are lost too, while posts, texts and settings stay. First look for its file in every copy of the secrets. Only then give it up by its number, here 1:

  ```sh
  docker compose stop app media broker backup
  sh init-secrets.sh
  docker compose run --rm cli kronaut media forget-key 1 --yes
  docker compose up -d --force-recreate app media broker backup
  ```

  If the file is still there but empty or broken, delete it before the script runs: `sudo rm ../../secrets/media_keys/1`. The script makes a new key when none is left. Without `--yes` the third command only says what it would do. After the start Kronaut looks at every file and lists those that don't open as damaged. Adding the same photo or video again puts it back. If a backup needs the lost key, add `--lost-media-key 1` to `kronaut import`. If you find the lost key's file later, put it back only when no file with its number is there, and never over another one: the new key may have that number by now, and the files since then need it.
- **To open files by hand,** without a database: `kronaut media open` writes a plain copy of every media file in a folder. For example, unpack an archive of `kronaut export` with `age` and `tar`, put its `media/` folder into `data/backups/` and give it to uid 65532. Then:

  ```sh
  docker compose run --rm cli kronaut media open /backup/media --out /backup/media-open
  ```

  You can repeat it after a stop: files that are there already stay as they are. Delete both folders afterwards. In a nightly backup the photos and videos lie under other names, so [import](#6-backups-upgrades-and-logs) it instead.

### Workspace export

An owner can take a copy of one workspace: **Settings → Workspace data → Make an export**. It is no backup: Kronaut can't import it. The file stays in `exports/` in the server's data directory for 3 days, or until a newer export is ready. It goes earlier when data in it has to be deleted: a channel's, for example after a disconnect, or a reviewer's when you erase them. Making one needs as much free disk space as the workspace's media plus 1 GiB.

The zip holds:

```text
manifest.json              format, version, workspace id, time, rows per file, media and logos that were missing or damaged, cleared videos
data/<table>.json          one JSON array per table, one row per line
media/<media id>.<ext>     each media file as Kronaut stores it, not the file you uploaded
thumbnails/<media id>.webp the thumbnail of a video whose file was deleted after publishing
logos/<logo id>.png        each logo of a brand
```

- **Names and ids** are those of the database, so rows can be joined: `item_media.media_asset_id` is the name of a file under `media/`. Times are in UTC, and binary values such as hashes are hex text that starts with `\x`.
- **Members** are in `data/members.json`, with their role, name and email address.
- **Left out:** passwords, keys, tokens, channel sign-ins, and what the server only needs for its own work.
- **Addresses of webhooks and feeds** go in as they were entered. If one contains a token, the token is in the zip too.
- **More than 4 GB:** the zip then uses the ZIP64 format. `unzip` opens it, as do most zip programs of today. The Archive Utility of macOS may not; use `unzip` in the Terminal there.

### Deleting a workspace

An owner deletes a workspace under **Settings → Workspace data → Delete workspace**. It closes at once, its scheduled posts are canceled, and for 7 days an owner can undo it under **Settings → Account**. After that Kronaut deletes its posts, media, statistics, channels and audit log. It does the last step only while publishing isn't paused.

If its owners are gone, do it from the server. The workspace's id is in the address of its API and MCP endpoints, `/v1/workspaces/<id>/…`:

```sh
docker compose run --rm cli kronaut workspace delete <workspace id>
docker compose run --rm cli kronaut workspace undo-deletion <workspace id>
```

Both only say what they would do until you add `--yes`. Backups hold a deleted workspace until they rotate out, about 5 weeks. Before you go back to a Kronaut version without this feature, undo the open deletions or let them finish.

An owner or admin erases a reviewer, someone outside the workspace who got a review link, under **Settings → Review links → Erase this reviewer**. It ends every review link to that address in the workspace and removes the name and address from the links, comments and decisions. It can't be undone. Backups keep both until they rotate out.

## 7. Troubleshooting

Run the commands in this section on the server, from `infra/compose`, unless it says otherwise.

- **`dependency failed to start: container kronaut-app-1 is unhealthy`, or `app` keeps restarting:** run `docker compose logs app` and read the last line with `"level":60`. Fix the cause, then run `docker compose up -d`.
  - A message that starts with a variable name, such as `KRONAUT_PUBLIC_URL`: that value in `.env` is wrong.
  - `Access certs request failed`, or an error that names `<team>.cloudflareaccess.com`: the app reads your team's keys from there when it starts. Check `ACCESS_TEAM_DOMAIN` in `.env`, and that the server can reach the internet and resolve names.
- **Settings → System counts damaged files:** a stored file is missing or has other bytes than Kronaut wrote. Kronaut reads all files once a week and the damaged ones every day, and makes a video's thumbnail again by itself.
  - Run `docker compose logs app | grep "a stored file"` to see which files. If a disk or folder was away for a while, mount it again: files that are good again leave the list on the next day.
  - Copy a file that stays damaged back from your backup of the media, or add the image or video again in Kronaut, which puts the same file back. A file you copy back may be encrypted or not, and must belong to the container user, or Kronaut can't open it: `sudo chown 65532:65532 <file>`, or with `-R` for a whole folder. Then run `docker compose restart app`: Kronaut encrypts the files that aren't, one after another, and until its turn such a file doesn't show. Without the restart it does so on the next day.
  - Files that a lost [media key](#media-key) encrypted count as damaged too.
- **A background job named `media_clearing` failed:** it deletes the files of published videos in workspaces that turned this on, and runs again every hour. `docker compose logs app | grep "a video could not be cleared"` shows which file could not be deleted and why. When the media folder is empty, the wrong one or can't be read, it deletes nothing and gives the same reasons as `media_check` below.
- **A background job named `media_encrypt` failed:** it encrypts the files from before and those you put back, and moves files to a new [media key](#media-key). It runs again every day and at each start of `app`. `docker compose logs app | grep "a stored file could not be encrypted"` shows which file and why; the file stays as it was. The reasons about the media folder and the free disk space are those of `media_check` below.
- **A background job named `media_check` failed:** **Settings → System** shows the reason, and the next look is on the next day. With the first two reasons no file was marked as damaged because of them.
  - `the media folder is empty or the wrong one`: Kronaut has files on record and finds none of them. Check the media volume.
  - `none of the stored files can be read, although the media folder has them`: with `(EACCES)` the files belong to another user, for example after root copied them back. Give the media folder to uid 65532 as above. With `(EIO)` the disk is broken.
  - `too little free disk space for a temporary file`: making a thumbnail again needs room for a copy of its video, and 1 GiB must stay free beside it. Free some space.
  - `the run was cut off`: the worker was killed during the look, most often because the server ran out of memory. The look goes on at the next day's run.
- **`app`, `media` or `broker` doesn't start and its last line names `KRONAUT_MEDIA_KEYS_DIR`:** a [media key](#media-key) is missing, can't be read, is empty or broken, or isn't the one this database knows. The message names the version, or says that the folder has none. With `sudo`, put that file from your copy of the secrets back into `../../secrets/media_keys/`, all of them if the folder is empty, and rerun `sh init-secrets.sh`. Then run `docker compose up -d --force-recreate app broker media`: one that is still running, such as `media`, keeps the key it read at its start. Don't use `kronaut media forget-key` unless the key is lost for good.
- **No photo or video shows, and `media` logs `no media is served, because of the state file of the media folder`:** that small file (`.keys.json`) tells the media server which keys count. `app` writes it at each start and once a day, so run `docker compose restart app`. If the line names a media key, do what the point above says.
- **Settings → System says the broker is unreachable or doesn't answer,** or `broker` keeps restarting: run `docker compose logs broker` and read the last line with `"level":60`.
  - `password authentication failed`: `migrate` sets this password on every run. Run `docker compose up -d --force-recreate migrate broker`.
  - `must be a login of kronaut_broker alone`: somebody changed the database roles by hand. The message says what is wrong. Take that change back; running `migrate` again repairs the attributes and memberships of the login itself.
  - `too many connections for role "kronaut_app_login"` in the log of `app`: that login may hold 75 connections, which is enough for this stack. If you run more copies of `app`, see [Operations](../architecture/11-operations.md).
  - Anything else: fix the cause, then run `docker compose up -d broker`. A running app keeps working meanwhile, but `docker compose up -d` starts a new one only once `broker` is healthy.
- **`Permission denied` when you write a file in `secrets/`:** the file belongs to a container user already. Delete it with `rm -f`, write it again and rerun `sh init-secrets.sh`.
- **`backup` logs `EACCES`:** `data/backups` doesn't belong to uid 65532. Rerun `sh init-secrets.sh`, then `docker compose restart backup`. The script doesn't touch a directory you set in `KRONAUT_BACKUP_DIR`; for that one see [§6](#6-backups-upgrades-and-logs).
- **A plain 403 from the app** (not the Cloudflare login page):
  - The Access assertion was missing or invalid. The reason is logged at warn level in `docker compose logs app`.
  - Check that `ACCESS_AUD` is the AUD of the app application (not of the bypass one) and that `ACCESS_TEAM_DOMAIN` matches **Zero Trust > Settings**.
  - A request that reaches the app without passing Access, for example through a route that isn't covered by the Access application, also gets this 403.
- **A provider can't fetch `/oauth/…`:** the bypass application is missing, or its path doesn't match. Test with `curl -i https://kronaut.example.com/oauth/bluesky/oauth-client-metadata.json` from a machine that isn't logged in to Access.
- **The tunnel is down:**
  - Run `docker compose logs cloudflared`. "Provided Tunnel token is not valid" means the token file is wrong: rewrite it as in step 3, rerun `init-secrets.sh`, then run `docker compose restart cloudflared`.
  - Check that the route Service URLs are exactly `http://app:3000` and `http://media:3000`. With [direct media](#direct-media) there is no `media` route.
  - `cloudflared` waits for `app` to be healthy, so check `docker compose ps` first.
- **"Download" always says that the file couldn't be downloaded:** check that your browser reaches `https://media.example.com/m/x`, which answers 404. If it fails only in Safari, something in front of that address adds a frame header; see [Tunnel](#tunnel).
- **`migrate` fails:** run `docker compose logs migrate`.
  - `password authentication failed`: the secrets were regenerated after the database volume was created. The init script in `postgres-init/` creates the login roles only on the volume's first start. Restore the old `secrets/`, or, on a stack with no data yet, run `docker compose down -v` and start again.
  - A checksum error is a real migration problem. Don't edit the schema by hand.
  - `canceling statement due to lock timeout`: something else held a table for more than a few seconds. Nothing is half-applied; run `docker compose up -d` again.
- **`migrate` doesn't finish:** it waits for a backup or another long database session, such as a forgotten `psql`, and goes on by itself once that ends. The app stays down until then. Its last log line says that it waits for open transactions. Stopping and starting it doesn't help: the database finishes the first run's work before it lets the next one in, and the log then says that another migrate run is still working.
- **`permission denied` reading `/run/secrets/…`:**
  - The file's owner doesn't match the container user. Rerun `sh init-secrets.sh`. It sets `postgres_*` to uid 70 and everything else to uid 65532, all `0400`.
  - Rootless Docker and `userns-remap` shift uids, so the script's owners won't match there. Run the stack with rootful Docker, or chown the files to the remapped uids yourself.
  - On SELinux hosts, the bind-mounted files may also need a label: `chcon -R -t container_file_t ../../secrets/*`.
- **`bind source path does not exist` for a secret:** a file is missing from `secrets/`. Rerun `init-secrets.sh`; it prints what it created. `cloudflared_token` is the only file you add yourself.
- **`compose.assistant.yaml` isn't found:** Kronaut no longer has the assistant this file was for. Take `:compose.assistant.yaml` out of `COMPOSE_FILE` in `.env`, delete `../../secrets/ai_api_key` and revoke that key at the AI company.
