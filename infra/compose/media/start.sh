#!/bin/sh
set -eu

host=${KRONAUT_MEDIA_URL#https://}
host=${host%/}
case "$KRONAUT_MEDIA_URL" in
  https://*) ;;
  *) host= ;;
esac
case "$host" in
  *.*) ;;
  *) host= ;;
esac
case "${host##*.}" in
  *[!0-9]*) ;;
  *) host= ;;
esac
case "$host" in
  '' | *[!A-Za-z0-9.-]* | [.-]* | *..* | *[.-])
    echo "KRONAUT_MEDIA_URL must be https:// and a domain name, with no port or path" >&2
    exit 1
    ;;
esac

export MEDIA_HOST="$host"
exec caddy "${1:-run}" --config /etc/caddy/media/Caddyfile --adapter caddyfile
