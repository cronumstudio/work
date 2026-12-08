# Cronum Work: suite-core's host with the modules under modules/. No npm
# dependencies (node:sqlite is built in).
#
# The base by its exact version and digest: a build never takes whatever node:24-alpine a
# machine has cached, and Dependabot (.github/dependabot.yml) opens a pull request for each new
# Node 24 release and each rebuild of it (a new digest), which CI builds and starts. The Alpine
# release in the tag (alpine3.24) moves by hand: Dependabot keeps a tag's suffix.
FROM node:24.23.0-alpine3.24@sha256:da569d43a16b0fb87cfd57abdbf55e8bf7175a19683ebca4328bbddb68061a4c

# tzdata: "today" and due dates in the install's time zone (TZ; UTC when it is not set). su-exec:
# to drop privileges after fixing the data volume. (wget, for the health check, is busybox's.)
RUN apk add --no-cache tzdata su-exec

LABEL org.opencontainers.image.title="Cronum Work" \
      org.opencontainers.image.description="Tasks, Projects, Next and Notes as one app" \
      org.opencontainers.image.source="https://github.com/cronumstudio/work" \
      org.opencontainers.image.licenses="AGPL-3.0-only AND LicenseRef-Cronum-Brand"

WORKDIR /app

# The host and its copy of suite-core, and each module's server and pages: what
# runs. .dockerignore leaves out the rest before it is copied (so no layer holds
# it): the tests and docs of suite-core and of each module, and the modules' own
# copies of suite-core, on purpose: they run on the host's (server/one-suite.mjs).
#
# The image also carries the licences and notices of what it holds (AGPL section 4, and the
# licences of the material under THIRD_PARTY_NOTICES.md): Work's own LICENSE, NOTICE.md,
# REUSE.toml, THIRD_PARTY_NOTICES.md, LICENSES/ (the licence texts REUSE.toml names) and
# third-party-licenses/ (the texts of the GPL and LGPL that Alpine's packages are under; the
# written offer of their source is in THIRD_PARTY_NOTICES.md), and, through server/ and
# modules/, those of suite-core and of each module: .dockerignore lets them through.
COPY package.json ./
COPY LICENSE NOTICE.md REUSE.toml THIRD_PARTY_NOTICES.md ./
COPY LICENSES ./LICENSES
COPY third-party-licenses ./third-party-licenses
COPY server ./server
COPY public ./public
COPY shell ./shell
COPY modules ./modules
# A clone made without its submodules has their folders, empty: the build stops here with the
# command that checks them out, instead of making an image that can't start (server/checked-out.js).
RUN node server/checked-out.js
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh

ENV DATA_DIR=/data \
    NODE_ENV=production \
    PORT=3463 \
    HOST=0.0.0.0
RUN mkdir -p /data && chown node:node /data

EXPOSE 3463
VOLUME ["/data"]

# The commit this image was built from: About links to that exact source (AGPL section 13).
# image.yml passes it; a plain `docker build` leaves it empty, and About links to the release tag.
ARG SOURCE_REVISION=
ENV SOURCE_REVISION=${SOURCE_REVISION}

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server/index.js"]
