# Cronum Work

Tasks, Projects, Next and Notes as one app: one account, one sign-in and one database, with one
connection for your AI assistant. Each app is a module at its own path (`/tasks/`, `/projects/`,
`/next/`, `/notes/`) that each person turns on or off, and on a wide screen they open side by
side, in windows of one page.

![Cronum Work on a tablet: a task list in Tasks next to a project's Gantt chart in Projects](docs/images/desk.jpg)

<p>
  <img src="docs/images/next-phone.jpg" width="260" alt="Next on a phone: each project's lines, with the last step done and the next one">
  <img src="docs/images/notes-phone.jpg" width="260" alt="Notes on a phone: a Markdown note with headings, lists and a checklist">
</p>

| Module | What it is for | Repository |
| --- | --- | --- |
| **Tasks** | To-do and shopping lists, My Day, reminders, sharing a list with someone | [cronumstudio/tasks](https://github.com/cronumstudio/tasks) |
| **Projects** | Plans with phases, dates and dependencies; list, board, Gantt and dashboard | [cronumstudio/projects](https://github.com/cronumstudio/projects) |
| **Next** | Where each project is and what comes next, kept up to date by you or your AI | [cronumstudio/next](https://github.com/cronumstudio/next) |
| **Notes** | Notebooks of Markdown notes, with tags, templates and daily notes | [cronumstudio/notes](https://github.com/cronumstudio/notes) |

Around them, Work adds a calendar and a daily summary with what has a date in every module, links
between items of different modules, and an installable web app that keeps working offline.

It is plain Node 24 with no npm dependencies and SQLite built in, on the platform the modules share,
[suite-core](https://github.com/cronumstudio/suite-core).

## Run it on your own server

With Docker Compose, from a clone of this repository:

```sh
git clone https://github.com/cronumstudio/work.git cronum-work
cd cronum-work
cp .env.example .env        # set BASE_URL and TRUST_PROXY
docker compose up -d
docker compose logs work    # the first start prints the administrator's first password
```

Compose runs the published image, `ghcr.io/cronumstudio/work` (`:latest`; `:X.Y.Z` and `:X.Y`
for each release; `:main` for the `main` branch, and `:sha-<commit>` for each of its commits).
When the image can't be pulled, it builds one from the clone instead, once suite-core and the
modules are checked out (without them, the build stops and gives this command):

```sh
git submodule update --init server/suite modules/tasks modules/notes modules/projects modules/next
docker compose up -d --build
```

[docs/self-hosting.md](docs/self-hosting.md) has the rest: HTTPS with a reverse proxy (Caddy),
every setting, sign-in with your own OpenID Connect provider, running without Docker, backups and
restores, upgrading, moving your data from the hosted service, and connecting an AI assistant.

## Your AI assistant (MCP)

Work has one [MCP](https://modelcontextprotocol.io) endpoint for every module, at `/mcp`, with
about 80 tools: add tasks, plan and reschedule projects, log progress in Next, find and write notes.
It is its own OAuth 2.1 server, so pasting `https://<your install>/mcp` into Claude, ChatGPT or
another client is enough to connect; clients that can't sign in use a token from Settings › Your
AI. The tools and their hints are in [docs/directory-listing.md](docs/directory-listing.md).

The hosted service's connector, `https://work.cronumstudio.com/mcp`, is in Claude's connectors
directory, ChatGPT's plugin directory and the official MCP Registry, as `com.cronumstudio/work`.

[![Cronum Work MCP connector](https://glama.ai/mcp/connectors/com.cronumstudio/work/badges/score.svg)](https://glama.ai/mcp/connectors/com.cronumstudio/work)

## The hosted service

Cronum Studio runs Cronum Work as a service at [work.cronumstudio.com](https://work.cronumstudio.com).
It is this code plus closed parts that are not in this repository and that Cronum Studio doesn't
offer under its licence: the integration with the payment providers of its subscriptions, and the
Croc game. The iPhone and Android apps, whose code isn't published either, connect only to the
hosted service; on your own server, install the web app from the browser instead.

## Development

```sh
git clone https://github.com/cronumstudio/work.git
cd work
git submodule update --init server/suite modules/tasks modules/notes modules/projects modules/next
DATA_DIR=./data-dev node server/index.js     # http://localhost:3463
npm test
```

Node 24 or newer. [CLAUDE.md](CLAUDE.md) describes the architecture (the host, the modules, the
one-page shell) and the conventions, for people and coding agents alike; suite-core's
[CONVENTIONS.md](https://github.com/cronumstudio/suite-core/blob/main/CONVENTIONS.md) has the rules
every repository follows. [CHANGELOG.md](CHANGELOG.md) lists what each version changed.

## Contributing and security

- [Contributing](https://github.com/cronumstudio/.github/blob/main/CONTRIBUTING.md): how to propose
  a change. A change to one module goes to that module's repository.
- [Contributor License Agreement](https://github.com/cronumstudio/.github/blob/main/CLA.md): a bot
  asks you to sign it on your first pull request.
- [Security policy](https://github.com/cronumstudio/.github/blob/main/SECURITY.md): how to report a
  vulnerability privately. Please don't open a public issue for one.

## License

Copyright (C) 2026 Martin Andersen (Cronum Studio).

The code of Cronum Work is free software: you can use, study, change and share it under the
GNU Affero General Public License, version 3 only (AGPL-3.0-only), as published by the Free
Software Foundation. The full text is in [LICENSE](LICENSE). It comes without any warranty and
without liability for damages, to the extent the law allows (sections 15 and 16 of the licence).

In short, if you share it, changed or not, the licence asks you to pass it on under the same terms
with its source code; and if you run a changed version for other people over a network, to offer
them the source code of that version (section 13). The licence itself is what counts.

Cronum Studio's hosted service runs this code with closed parts that aren't in this repository and
that Cronum Studio doesn't offer under this licence (see [The hosted service](#the-hosted-service)).

Third-party material in this repository and in its image keeps its own licence: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

**Names and logos.** The AGPL covers the code, not Cronum Studio's names and logos. As
[NOTICE.md](NOTICE.md) sets out under section 7 of the licence, it grants no trademark rights in
them, and a version that you change and make available to others needs its own name and logos. The
app icons in `public/icons/` and the screenshots in `docs/images/` aren't under the AGPL either:
keep them in unmodified copies, and replace them in a changed version that you make available to
others. How you may use the names and logos is explained in our
[trademark policy](https://github.com/cronumstudio/.github/blob/main/TRADEMARKS.md). Other product
names mentioned here are trademarks of their respective owners.

Contributions are accepted under the
[Contributor License Agreement](https://github.com/cronumstudio/.github/blob/main/CLA.md).
