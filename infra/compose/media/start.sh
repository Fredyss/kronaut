#!/bin/sh
set -eu

host=${KRONAUT_MEDIA_URL#https://}
host=${host%/}
case "$KRONAUT_MEDIA_URL" in
  https://*) ;;
  *) host= ;;
esac
case "$host" in
  '' | *[!A-Za-z0-9.-]*)
    echo "KRONAUT_MEDIA_URL must be https:// and a host name, with no port or path" >&2
    exit 1
    ;;
esac

export MEDIA_HOST="$host"
exec caddy "${1:-run}" --config /etc/caddy/media/Caddyfile --adapter caddyfile
