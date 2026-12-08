#!/bin/sh
# Container start-up.
#
# The data folder comes from the host and its owner rarely matches the
# container's user, so it is fixed here (as root) and then privileges are
# dropped: the application never runs as root.
set -eu

# Whatever the app writes (database, uploads, keys) is readable by its own
# user only.
umask 077

DATA_DIR="${DATA_DIR:-/data}"

# The owner fix below runs as root, so it is limited to the data volume and
# never reaches the application or system files. The path is checked as
# written and again once resolved, so `..` or a symlink can't step outside.
case "$DATA_DIR" in
  /data|/data/*) ;;
  *) echo "[entrypoint] DATA_DIR must be /data or a folder inside it" >&2; exit 1 ;;
esac
mkdir -p "$DATA_DIR"
DATA_DIR="$(readlink -f "$DATA_DIR")"
case "$DATA_DIR" in
  /data|/data/*) ;;
  *) echo "[entrypoint] DATA_DIR must resolve inside /data" >&2; exit 1 ;;
esac
export DATA_DIR

if [ "$(id -u)" = "0" ]; then
  # 1000 is the image's "node" user. An empty PUID (as an environment that lists it with no value
  # passes it) means the default too.
  RUN_UID="${PUID:-1000}"
  RUN_GID="${PGID:-$RUN_UID}"
  for value in "$RUN_UID" "$RUN_GID"; do
    case "$value" in
      ''|*[!0-9]*) echo "[entrypoint] PUID and PGID must be numbers" >&2; exit 1 ;;
    esac
    if [ "$value" -eq 0 ]; then
      echo "[entrypoint] PUID and PGID can't be 0: the application never runs as root" >&2
      exit 1
    fi
  done

  # Only what isn't the user's already: a whole `chown -R` walked and rewrote every file of the
  # volume (databases and every module's uploads) on each start, which grows with the uploads.
  # -h: a link is given to the user itself, never what it points at. (busybox find takes numeric ids.)
  if ! find "$DATA_DIR" \( ! -user "$RUN_UID" -o ! -group "$RUN_GID" \) -exec chown -h "$RUN_UID:$RUN_GID" {} + 2>/dev/null; then
    echo "[entrypoint] warning: could not change the owner of $DATA_DIR;"
    echo "[entrypoint] if the application cannot write, set PUID/PGID in .env"
  fi

  exec su-exec "$RUN_UID:$RUN_GID" "$@"
fi

# Already started without privileges (e.g. `docker run --user`, or `user:` in a compose file).
exec "$@"
