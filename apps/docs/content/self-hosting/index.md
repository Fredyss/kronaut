# Run Kronaut on your own server

Docker Compose on one Linux server, reached through a Cloudflare Tunnel. It's free, and your data stays with you.

## What runs

| Container | What it does |
|---|---|
| `app` | the web app, the API and the publishing |
| `media` | serves images and videos to the networks through signed links |
| `postgres` | the database, the only part that keeps state besides the media files |
| `cloudflared` | the tunnel, the only way in; no port is open to the internet unless you turn on [direct media](/self-hosting/cloudflare#direct-media) |
| `backup` | an encrypted backup every night |

## The way through

1. [Check the requirements](/self-hosting/requirements): a Linux server with Docker, about 1.5 GB of free memory, and a domain on Cloudflare.
2. [Install](/self-hosting/install) the code and create the secrets.
3. [Set up Cloudflare](/self-hosting/cloudflare): the tunnel and who may reach the app.
4. [Start](/self-hosting/start) and create your account.
5. [Register the networks](/self-hosting/network-apps) you want to post to.
6. [Look after it](/self-hosting/backups): backups, upgrades and logs.

If something doesn't start, [look here](/self-hosting/troubleshooting).

## Licence

Kronaut is under AGPL-3.0. Running it for yourself or your team asks nothing of you. If you change the code and let other people use your version over the internet, you have to offer them its source. [Set the source link](/self-hosting/start).

## Rather not run it yourself?

[Ask for a managed instance](https://kronautai.com/#access): a private Kronaut that we run for you.
