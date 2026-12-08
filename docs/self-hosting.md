# Self-hosting Cronum Work

Cronum Work runs on your own server as one container with one data volume: the four modules
(Tasks, Projects, Next and Notes), one account per person, one sign-in, one SQLite database, and one
MCP endpoint for AI assistants. This guide takes you from an empty server to a running install
behind HTTPS, and covers configuration, backups, upgrades, moving your data from the hosted
service and connecting an assistant.

- [Requirements](#requirements)
- [Install with Docker Compose](#install-with-docker-compose)
- [HTTPS with a reverse proxy](#https-with-a-reverse-proxy)
- [The first administrator](#the-first-administrator)
- [Signing in with OpenID Connect](#signing-in-with-openid-connect)
- [Configuration](#configuration)
- [Modules](#modules)
- [Data and backups](#data-and-backups)
- [Upgrading](#upgrading)
- [Moving your data from the hosted service](#moving-your-data-from-the-hosted-service)
- [Connecting an AI assistant (MCP)](#connecting-an-ai-assistant-mcp)
- [What is not included](#what-is-not-included)
- [Troubleshooting](#troubleshooting)

## Requirements

- A Linux server, VPS or NAS with Docker Engine and Docker Compose v2 (`docker compose`). The image
  is built for amd64 and arm64.
- Memory: Work itself uses about 60 MB when idle; 512 MB for the whole machine is enough for a
  small team. Disk: about 260 MB for the image, plus your data and attachments.
- A domain name pointing at the server, with ports 80 and 443 open, for HTTPS. Work answers on
  plain HTTP too, but browsers only install the web app and send notifications over HTTPS, and AI
  assistants that run in the cloud (Claude, ChatGPT) can only reach an address on the internet.
- Optional: an SMTP account, for invitations, sharing, password resets and alerts.

Nothing else: Work has no npm dependencies and no database server (SQLite is part of Node 24).

## Install with Docker Compose

1. Get the compose file and the example settings. Cloning the repository is the simplest way, and
   you need the clone anyway to build the image yourself:

   ```sh
   git clone https://github.com/cronumstudio/work.git cronum-work
   cd cronum-work
   cp .env.example .env
   ```

2. Edit `.env`. Two settings are required:

   - `BASE_URL`: the public address, exactly as people type it, for example
     `https://work.example.com`.
   - `TRUST_PROXY`: it must match what is in front of Work. `true` with one reverse proxy in front,
     as in this guide; `false` when people connect straight to the container's port. Left empty, it
     is `cloudflare`, which is only right behind Cloudflare. See [HTTPS with a reverse proxy](#https-with-a-reverse-proxy).

   Also set `TZ` (your time zone, such as `Europe/Berlin`) and `SECURITY_CONTACT` (where reports of
   a security problem in your install go). Everything else can stay as it is.

3. Start it:

   ```sh
   docker compose up -d
   docker compose ps          # "healthy" within a minute
   ```

   Then put the reverse proxy of the next section in front, and sign in.

Compose runs the published image, `ghcr.io/cronumstudio/work:latest`. Each release is also
published as `:X.Y.Z`, and as `:X.Y`, which follows that version's fixes; the `main` branch as
`:main`, and each of its commits as `:sha-` and the commit's first 7 characters. When that image
can't be pulled, Compose builds it from your clone instead; for that, check out suite-core and the
four modules first (without them, the build stops and gives this command):

```sh
git submodule update --init server/suite modules/tasks modules/notes modules/projects modules/next
docker compose up -d --build
```

Name the submodules, as above: Work needs these five, and not `--recursive` (each module's own
copy of suite-core isn't used).

The container listens on port 3463, published on `127.0.0.1` only (`HOST_PORT` in `.env` changes
the port), so it is reachable from the reverse proxy on the same machine and not from the network.

### Without Docker

Work also runs on Node 24 alone, from a clone with suite-core and the modules checked out (the
`git submodule` line above): `node --env-file=.env server/index.js`. Then a few settings that the
image sets itself are yours, under "Without Docker only" in `.env.example`: `NODE_ENV=production`,
`HOST` and `PORT` (Work listens on `0.0.0.0`, every interface, and `3463` by default) and
`DATA_DIR` (`./data`, under the folder Work starts from, by default). Behind a reverse proxy on the
same machine, set `HOST=127.0.0.1`: with `TRUST_PROXY=true`, whoever reached the port directly
could write the address that failed sign-ins and the rate limits count by. With Docker Compose,
leave them out of `.env`: the compose file and the volume count on the image's values.

## HTTPS with a reverse proxy

Put a reverse proxy in front of Work for its name and HTTPS. With [Caddy](https://caddyserver.com),
which gets and renews the certificate by itself, save this next to `docker-compose.yml` as
`docker-compose.override.yml` (Compose reads it with the main file):

```yaml
services:
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy-data:/data
      - caddy-config:/config
    depends_on:
      - work

volumes:
  caddy-data:
  caddy-config:
```

and this as `Caddyfile`, with your domain:

```text
work.example.com {
	reverse_proxy work:3463
}
```

In `.env`, set `BASE_URL=https://work.example.com` and `TRUST_PROXY=true`, then run
`docker compose up -d`.

**`TRUST_PROXY`** decides where Work takes a visitor's IP address from; failed sign-ins and the
rate limits are counted per address. A proxy adds the address it saw to `X-Forwarded-For`; Work
trusts that many entries from the end and no more, because the rest is whatever the visitor sent.

| Value | When |
| --- | --- |
| `true` | One reverse proxy in front (Caddy, nginx, Traefik) |
| `2`, `3`… | That many proxies in a row (a load balancer, then your proxy) |
| `false` | Nothing in front: people connect straight to the container's port |
| `cloudflare` | Cloudflare in front of one reverse proxy: the address is Cloudflare's `CF-Connecting-IP`, believed only from Cloudflare's own addresses. Imports are capped at 95 MB, Cloudflare's limit |

Set it explicitly, to match what is in front of Work: left empty, Work uses `cloudflare`, the hosted
service's setting, which is only right behind Cloudflare and a reverse proxy. When Work is exposed
directly, with nothing in front of its port, it must be `false`: with `true`, a number or
`cloudflare`, Work would read the address from headers that the visitor writes, and the limits on
failed sign-ins and sign-ups would no longer hold.

Any other proxy works the same way. It must pass the `Host` header, add `X-Forwarded-For`, keep
server-sent events (`/api/events`) unbuffered (Work sends `X-Accel-Buffering: no`, which nginx
honours) and allow request bodies as big as the imports and attachments you expect (nginx's
`client_max_body_size` is 1 MB by default).

## The first administrator

On its first start, with local accounts (the default), Work creates an administrator named `admin`
(`ADMIN_USER`) and prints a random password once in the log:

```sh
docker compose logs work
```

```text
  ┌──────────────────────────────────────────────────────────┐
  │  ADMIN_PASSWORD was not set, so a random password was    │
  │  created for the first sign-in:                          │
  │                                                          │
  │      ****************                                    │
  │                                                          │
  │  Copy it now: it is not shown again. Change it after     │
  │  signing in, in Settings.                                │
  └──────────────────────────────────────────────────────────┘
```

Sign in at `BASE_URL` with it, change it in Settings, and choose the modules you want to use.
`/admin` is the administration panel: accounts, plans, notifications, activity. With `SIGNUP=admin`
(the default) only the administrator creates accounts there; `invite` and `open` let people in by
invitation or on their own (both need mail).

To choose the password yourself instead, set `ADMIN_PASSWORD` (10 characters or more) before the
first start. Set `ADMIN_EMAIL` and mail too, so a forgotten password can be reset by email.

The log keeps the password until the container is recreated (a change to `.env` recreates it). If
you lose it before signing in for the first time, the install is still empty, so start it afresh
with a new password:

```sh
docker compose rm -sf work
docker volume rm cronum-work_work-data
docker compose up -d
```

## Signing in with OpenID Connect

With `AUTH_PROVIDER=oidc`, people sign in through your own identity provider (Authentik, Keycloak,
Zitadel…) instead of with passwords kept by Work. No administrator is created on the first start:
the administrator is whoever signs in with the address in `ADMIN_EMAIL`.

1. At the provider, create an OpenID Connect application (a client) for Work, with the redirect URI
   `BASE_URL/auth/callback` (`https://work.example.com/auth/callback`).
2. In `.env`:

   ```sh
   AUTH_PROVIDER=oidc
   OIDC_ISSUER=https://auth.example.com/application/o/work/
   OIDC_CLIENT_ID=work
   # The client's secret; empty for a public client.
   OIDC_CLIENT_SECRET=
   # The button says "Sign in with Authentik".
   OIDC_NAME=Authentik
   ADMIN_EMAIL=you@example.com
   ```

   Keep each comment on a line of its own: Docker Compose reads a comment after an empty value
   (`OIDC_CLIENT_SECRET=  # …`) as the value itself.

3. `docker compose up -d`, and sign in through the provider with that address.

Set `ADMIN_EMAIL`. Without it nobody who signs in becomes an administrator, and with `SIGNUP=admin`
(the default) nobody gets an account at all: every sign-in ends on "Accounts here are created by
invitation only." Setting it and restarting is enough: no account was made meanwhile, and the next
sign-in with that address becomes the administrator.

Work only believes an address the provider says it has verified: the ID token's `email_verified`
must be `true`. Without it, an address is never the administrator's and never leads to an account
made for it. Check that your provider sends it for the address you sign in with; some send `false`
until the address is marked verified there.

Who else gets an account follows `SIGNUP`:

- `admin` or `invite`: the administrator makes each person's account in /admin › Accounts, with
  their email; they then sign in through the provider with that address, verified.
- `open`: everyone the provider lets through gets an account on their first sign-in. Choose it when
  the provider already decides who may use Work.

## Configuration

Every setting is an environment variable, set in `.env`: `.env.example` lists every one an install
may need, with what each does. Restart with `docker compose up -d` after changing it. An empty value
counts as not set. A few more are only for development and the tests (`HOT_RELOAD`,
`NOTICE_DELAY_MS`, `REMINDERS_EVERY_MS`, `STRIPE_API_BASE`, `WORKOS_API_URL`) or for a module run on
its own (`DIGEST_HOUR`, Projects' daily summary, which Work's own replaces).

**The install**

| Variable | Default | What it does |
| --- | --- | --- |
| `BASE_URL` | (required) | The public address. Decides Secure cookies, the MCP's OAuth issuer and the links in emails |
| `TRUST_PROXY` | `cloudflare` | Whose word to believe for a visitor's address (above). Set it to match what is in front of Work: `false` with nothing in front |
| `TZ` | `UTC` | Time zone of "today", due dates and reminders when a person hasn't chosen one |
| `DEFAULT_LANGUAGE` | `en` | `en`, `es`, `fr`, `de` or `it`, when nothing says which language a person reads |
| `MODULES` | every module in the image | Which modules this install mounts, in order: `tasks`, `notes`, `projects`, `next` |
| `ORIGIN_VISITS_TOKEN` | (empty) | Only if a website of yours tells this install of its visits, for /admin › Origins: a secret of 24 characters or more that its server sends with each one (`POST /api/origins/visits`). Empty, visits aren't counted and that route isn't there; the rest of Origins works the same. Origins knows the tag of the link an account followed and the site before it only with `AUTH_PROVIDER=oidc` or `workos`; with `local`, how each account was made and no more |
| `SECURITY_CONTACT` | `ADMIN_EMAIL` | The contact of `/.well-known/security.txt`: a `mailto:` or `https:` address, or an email. With neither this nor `ADMIN_EMAIL`, there is no `security.txt`. Set your own |
| `PUID`, `PGID` | `1000` | The owner of the data volume inside the container, never 0 |
| `SESSION_SECRET` | generated | Leave empty: generated on the first start and kept in the database |
| `SECURE_COOKIES` | from `BASE_URL` | `true` or `false` to force Secure cookies |
| `IMPORT_MAX_MB` | 512 and 4096 | A ceiling in MB on the copy of data an import takes. The limits are 512 for one person's copy and 4096 for the whole install's; this can lower them, not raise them |
| `HOST_PORT` | `3463` | Compose only: the port published on `127.0.0.1` |
| `WORK_IMAGE` | `ghcr.io/cronumstudio/work:latest` | Compose only: the image, to pin a version |
| `NODE_ENV` | `production` in the image | Without Docker only: `production`, as the image has it |
| `HOST`, `PORT` | `0.0.0.0`, `3463` | Without Docker only: the address and port Work listens on; `HOST=127.0.0.1` behind a reverse proxy on the same machine ([Without Docker](#without-docker)) |
| `DATA_DIR`, `DB_PATH` | `/data` in the image, else `./data`; `DATA_DIR/work.db` | Without Docker only: where the data is kept, and the database |

**Accounts and sign-in**

| Variable | Default | What it does |
| --- | --- | --- |
| `AUTH_PROVIDER` | `local` | `local` (passwords kept by Work), `oidc` (any OpenID Connect provider) or `workos` |
| `ADMIN_USER`, `ADMIN_PASSWORD` | `admin`, random | The first administrator, created on the first start (local accounts) |
| `ADMIN_EMAIL` | (none) | The administrator's email; with `oidc` or `workos`, whoever signs in with it verified administers |
| `ADMIN_DISPLAY_NAME` | `ADMIN_USER` | The administrator's name as shown |
| `SIGNUP` | `admin` | Who creates accounts: `admin`, `invite` or `open` |
| `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | (none) | With `oidc`: the provider (Authentik, Keycloak, Zitadel…) and Work's client there, whose redirect URI is `BASE_URL/auth/callback` |
| `OIDC_NAME`, `OIDC_SCOPES` | `OpenID Connect`, `openid email profile` | How the sign-in button names the provider, and the scopes asked |
| `WORKOS_API_KEY`, `WORKOS_CLIENT_ID`, `WORKOS_AUTHKIT_DOMAIN` | (none) | With `workos`: a WorkOS environment, with `BASE_URL/auth/callback` as a redirect |
| `WORKOS_MCP_AUDIENCE`, `WORKOS_TWO_FACTOR` | (none), `on` | With `workos`: `BASE_URL/mcp` as the MCP tokens' audience; who is offered two-step verification (`on`, `admins`, `off`) |

Local accounts have two-step verification (an authenticator app) in Settings.

**AI assistants, mail and notifications**

| Variable | Default | What it does |
| --- | --- | --- |
| `MCP_OAUTH` | on | `off` leaves only tokens made in Settings › Your AI |
| `CIMD_ALLOW_PRIVATE_HOSTS` | `false` | `true` lets OAuth clients whose metadata document is on a private address (your LAN) connect |
| `ADMIN_MCP_TEST_EMAILS` | (none) | The emails the administrator's connector (`BASE_URL/admin/mcp`, /admin › Connector) may make test accounts with, comma-separated: `someone+*@example.com`. The only accounts it deletes are the test accounts it made |
| `MAIL_PROVIDER` | `log` | `smtp` to send mail; `log` only writes each email to the server's log |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE` | (none), 587, `starttls` | The SMTP server; `MAIL_SECURE` is `tls` (465), `starttls` or `none` |
| `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | (none) | The account on that server, and the sender: `Cronum Work <work@example.com>` |
| `MAIL_STRANGERS_PER_DAY` | `100` | The most invitations a day to addresses with no account |
| `ALERT_EMAIL` | (none) | Who gets an email when the server fails, at most one per kind every 30 minutes; needs `smtp` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | generated | Web Push keys; leave them empty and Work generates and keeps a pair |

**Plans and extras**

| Variable | Default | What it does |
| --- | --- | --- |
| `PLANS`, `DEFAULT_PLAN` | one free plan, no limits | Leave them empty on your own server. `PLANS=cronum-work` applies the hosted service's Free and Pro limits |
| `LEGACY_DOMAINS` | (none) | `tasks.example.com=tasks,…`: old addresses of the standalone apps, redirected to their module here |
| `MICROSOFT_CLIENT_ID` | (none) | Tasks: an app registered at Microsoft, so Settings offers to bring lists from Microsoft To Do; its redirect URI, of the "Single-page application" kind, is `BASE_URL/tasks/api/import/microsoft`. The steps are in [Tasks' installation guide](https://github.com/cronumstudio/tasks/blob/main/docs/installation.md#importing-from-microsoft-to-do). Empty, that import isn't offered |

**About, the licence and your own pages**

Settings › About links to the source code of the version that runs. The AGPL (section 13) asks
whoever runs a changed copy for other people over a network to offer them its source: if you change
Work, point `SOURCE_URL` at your code.

| Variable | Default | What it does |
| --- | --- | --- |
| `SOURCE_URL` | `https://github.com/cronumstudio/work` at this version | Where the source code of your version is, for example `https://git.example.org/you/work/src/commit/{ref}`: `{ref}` becomes `SOURCE_REVISION`, or `v<version>` without one. The default is only right for a copy nobody changed |
| `SOURCE_REVISION` | the image's commit | The commit or tag the running code was built from |
| `SOURCE_MODIFIED` | (none) | Who changed the code and when, shown under the copyright (section 5(a) of the licence) |
| `TERMS_URL`, `PRIVACY_URL`, `COOKIES_URL`, `LEGAL_URL`, `SUPPORT_URL` | (none) | Your own terms, privacy policy, cookie policy, legal notice and support page, linked from Settings › About. With `TERMS_URL` or `PRIVACY_URL`, every account made from then on accepts them once |
| `TERMS_VERSION` | (none) | With those: the version of the terms an account accepts, recorded with the acceptance (a date, such as `2027-01-01`, or a short name) |
| `SIGNUP_URL` | (none) | Where "Start free" leads on the public page of something shared by link; empty, those pages invite nobody to sign up |

The rest of `.env.example`, under "a paid service and the phone apps", is for running Work as a paid
service and for the phone apps (payments, store purchases, native notices and app links): leave it
empty. The start then logs that iPhone and Android notices and app links are off, which is expected.

## Modules

The image holds all four modules. `MODULES` mounts some of them only (`MODULES=tasks,notes`); empty,
it mounts every one. Each person also turns modules on and off for themselves in Settings ›
Modules, and the first sign-in asks which ones they want.

Each module is its own repository: [Tasks](https://github.com/cronumstudio/tasks),
[Projects](https://github.com/cronumstudio/projects), [Next](https://github.com/cronumstudio/next) and
[Notes](https://github.com/cronumstudio/notes), checked out here as submodules under `modules/`, and
all of them run on Work's copy of [suite-core](https://github.com/cronumstudio/suite-core)
(`server/suite`). The modules' own Dockerfiles and compose files are development tools; to run
them, run Work.

## Data and backups

Everything an install keeps is in its volume (`cronum-work_work-data`, mounted at `/data`):

- `work.db`: one SQLite database for every module, with the session secret and the Web Push keys
  (so a restore keeps sessions and notifications working), and its `-wal` and `-shm` files;
- `uploads/<module>/`: attachments.

Back them up together, taken at the same moment: a database without its files, or files without
their rows, is half a backup. The simplest consistent way is to stop Work for a few seconds:

```sh
mkdir -p backups && chmod 700 backups
docker compose stop work
docker compose run --rm --no-deps -v "$PWD/backups:/backup" --entrypoint sh work \
  -c 'umask 077 && tar czf /backup/work-$(date +%F).tgz -C /data .'
docker compose start work
```

A backup holds everything: password hashes, the session secret, the Web Push keys and every
user's data. That is why the folder is `700` and `umask 077` makes the archive readable only by
its owner. Keep the copies you move off the server just as private (encrypted, or on storage only
you can read).

Run it every night (cron or a systemd timer), keep a few days of copies, and copy them off the
server.

To restore one, into the same install or a new one:

```sh
docker compose stop work
docker compose run --rm --no-deps -v "$PWD/backups:/backup:ro" --entrypoint sh work \
  -c 'find /data -mindepth 1 -delete && tar xzf /backup/work-2026-11-19.tgz -C /data'
docker compose start work
curl -s https://work.example.com/health
```

On its start Work gives the files back to its own user (`PUID`), and `/health` answers
`{"ok":true,…}` once it can read the database (503 when it can't). Try a restore once, on another
machine or volume, before you need it. Restoring a backup on a new server is also how you move a
whole install there.

## Upgrading

Releases are listed in [CHANGELOG.md](../CHANGELOG.md). To upgrade:

1. Back up the volume (above).
2. Choose the version: pin it in `.env` (`WORK_IMAGE=ghcr.io/cronumstudio/work:0.123.0`) rather
   than following `latest`, so an upgrade happens when you decide. `:0.123` takes that version's
   fixes and nothing more (in `0.x` a patch release never changes an interface).
3. Pull and restart:

   ```sh
   docker compose pull
   docker compose up -d
   docker compose logs work      # each new migration: "[db] migration … applied"
   curl -s https://work.example.com/version
   ```

Built from source, the same with `git pull`, the `git submodule update --init …` line of
[Install](#install-with-docker-compose), and `docker compose up -d --build`.

The database moves forward on its own: each start applies the migrations the new version brings,
and `/version` then names Work's version and each module's. There is no way down: an older version
refuses to start on a database a newer one has migrated, and says so, for example:

```text
Error: The database has migration suite 35 (affiliates), which this version of the application
does not know: it was written by a newer release.
```

To go back, restore the backup you took before upgrading, with the version you had.

## Moving your data from the hosted service

Each person moves their own data, module by module, with the export every account has (the same
steps work between any two installs):

1. At work.cronumstudio.com, open Settings, then for each module you use: *Tasks* (and *Projects*,
   *Next*, *Notes*) › **Your data** › **Download my data**. Each module gives a `.zip` of its own.
2. On your install, sign in with your account there and do the same in reverse: Settings › *Tasks*
   › **Your data** › **Import**, choose that module's file, check what it says it will bring, and
   confirm.

What travels: everything of yours in that module (lists and tasks, projects, Next's lines and
steps, notebooks and notes), with dates, numbers, order and the trash, and the attachments byte for
byte. Every item gets new ids, and nothing already in the install is touched unless you choose to
replace it.

What doesn't: your password, two-step verification, sessions, tokens, connected assistants and
notification subscriptions (set them up again), your plan and subscription, and what you share with
other people or they share with you, which stays where it is (the import says so).

Your install must run the same version as the hosted service, or a newer one: a copy made by a
newer version is refused ("That copy was made with a newer version: update this app first"). If the
latest release is still behind, the `:main` image, built from the latest code, is not.

## Connecting an AI assistant (MCP)

Work has one MCP endpoint for every module, at `BASE_URL/mcp` (Streamable HTTP). An assistant
reaches what the person who connected it can reach, in the modules they use; the tools and their
hints are listed in [directory-listing.md](directory-listing.md).

**With OAuth** (local or OIDC accounts, the default): Work is its own OAuth 2.1 authorization
server, with dynamic client registration and client ID metadata documents, so pasting the address
into the assistant is enough; it then asks you to sign in to Work and approve it. Settings › Your
AI has the steps for each assistant. For example, in Claude: Customize › Connectors › **+ Add** ›
**Add custom connector**, with `https://work.example.com/mcp`. Clients running in the cloud
(claude.ai, ChatGPT) must reach your install over the internet with HTTPS.

**With a token**, for clients that can't sign in: Settings › Your AI › Tokens › **Create token**,
then send it as `Authorization: Bearer <token>`. For example, with Claude Code:

```sh
claude mcp add --transport http work https://work.example.com/mcp \
  --header "Authorization: Bearer <token>"
```

With `AUTH_PROVIDER=workos`, WorkOS AuthKit is the authorization server instead (turn on dynamic
client registration there), and `WORKOS_MCP_AUDIENCE` should be `BASE_URL/mcp`.

## What is not included

Cronum Studio also runs Cronum Work as a hosted service, at work.cronumstudio.com. It is this code
plus closed parts that are not in this repository, and that a self-hosted install doesn't have:

- **Payments.** The hosted service's integration with its payment and store providers. Set up as
  `.env.example` has it, a self-hosted install charges nothing: with `PLANS` empty everyone has one
  free plan with no limits.
- **Croc,** the hosted service's game. Work starts and works the same without it.
- **The iPhone and Android apps.** They connect only to the hosted service, so native
  notifications, store purchases and app links don't apply. On your install, people install the
  web app instead (the browser's "Install" or "Add to Home Screen"), which works offline and gets
  Web Push notifications over HTTPS.
- **Operations.** Backups, monitoring and upgrades are yours (this guide shows how).

## Troubleshooting

- **The start logs warnings about iPhone and Android notices and app links.** Expected: those are
  for the phone apps of the hosted service.
- **"BASE_URL is required in production".** Set `BASE_URL` in `.env`.
- **Everyone's sessions show the proxy's address, and one person's failed sign-ins slow everyone
  down.** `TRUST_PROXY` doesn't match what is in front of Work: behind one proxy it must be `true`, and
  with nothing in front, `false`.
- **Imports or attachments over a size fail behind nginx.** Raise `client_max_body_size`.
- **Notifications or "Install app" don't show.** Both need HTTPS (`BASE_URL` with `https://`).
- **Nobody receives emails.** `MAIL_PROVIDER` is `log` by default: the emails are only in
  `docker compose logs work`. Set up SMTP.
- **The container can't write to `/data`** (a bind mount owned by another user): set `PUID` and
  `PGID` to that owner.
