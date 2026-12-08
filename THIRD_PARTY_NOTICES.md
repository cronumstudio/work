# Third-party notices

Cronum Work's code is free software, licensed under the GNU Affero General Public License, version 3
only (see [LICENSE](LICENSE)). Copyright (C) 2026 Martin Andersen (Cronum Studio). This file lists
the third-party material in this repository and in the image built from it,
`ghcr.io/cronumstudio/work`, which keeps its own licence.

## In this repository

### In the submodules

- `server/suite` is [suite-core](https://github.com/cronumstudio/suite-core), under the same
  licence, with its own notices in its `THIRD_PARTY_NOTICES.md`: the fonts (SIL Open Font License
  1.1), Lucide and Feather icons (ISC and MIT) and the AI assistants' marks (MIT and CC BY 4.0).
- `modules/tasks`, `modules/projects`, `modules/next` and `modules/notes` are Cronum Work's
  modules, under the same licence. Notes includes the Tiptap editor bundle (MIT) and four Lucide
  icons (ISC); Next, two Feather icons (MIT). Each lists them in its own `THIRD_PARTY_NOTICES.md`.

The image keeps this file, `LICENSE`, `NOTICE.md`, `LICENSES/` and `third-party-licenses/`, and the
`LICENSE`, `NOTICE.md` and `THIRD_PARTY_NOTICES.md` of suite-core and of every module.

## In the image

`ghcr.io/cronumstudio/work` is built on the official Node.js image for Alpine Linux, named by
version and digest in the `Dockerfile` (`node:24.22.3-alpine3.24` today), and adds Alpine's
`tzdata` and `su-exec` packages.

- **Node.js** is under the MIT License, with the licences of what it bundles listed in its
  [LICENSE](https://github.com/nodejs/node/blob/v24.22.3/LICENSE) file for that version.
- **Alpine Linux's packages** keep their own licences, some of them the GNU General Public License
  or the GNU Lesser General Public License (BusyBox and apk-tools among them); the texts of those
  licences (GNU GPL 2 and 3, GNU LGPL 2.1 and the GCC Runtime Library Exception) are in
  `third-party-licenses/`, next to this file and in the image. The Alpine Linux
  project builds the packages from the recipes, patches and build configuration in
  <https://gitlab.alpinelinux.org/alpine/aports>, in the branch of the Alpine release the image
  names, and from the upstream source archives those recipes name. For at least three years after
  we last make an image available, anyone may ask us at hello@cronumstudio.com for the complete
  corresponding source code of the packages under those licences in that image, and we'll provide
  it free of charge. Tell us which image you mean, by its tag or digest.

None of these is part of Cronum Work's code: they are separate programs the image carries next to
it.

## Trademarks

Other product names mentioned in this repository (for example Claude, ChatGPT, WorkOS, Docker or
Caddy) belong to their owners; mentioning them describes compatibility and implies no
endorsement. The licence grants no trademark rights in the Cronum names and logos, and the app icons
and screenshots aren't under it: see [NOTICE.md](NOTICE.md) and the
[trademark policy](https://github.com/cronumstudio/.github/blob/main/TRADEMARKS.md).
