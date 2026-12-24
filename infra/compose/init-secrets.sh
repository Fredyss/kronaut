#!/bin/sh
set -eu

HELPER_IMAGE=alpine:3.24.2@sha256:294b683cb724975bec92580e1e685676bd4b50bda910ddb8c51d4cabeaec77e6
POSTGRES_UID=70
KRONAUT_UID=65532

root=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
dir=${1:-$root/secrets}

umask 077
mkdir -p "$dir"
chmod 700 "$dir"
dir=$(CDPATH='' cd -- "$dir" && pwd)

exists() {
  [ -e "$dir/$1" ]
}

write() {
  printf '%s\n' "$2" > "$dir/$1"
  echo "created $1"
}

hex() {
  openssl rand -hex "$1"
}

base64_unpadded() {
  openssl rand -base64 "$1" | tr -d '\n='
}

uuid() {
  hex 16 | sed -E 's/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/\1-\2-4\3-a\4-\5/'
}

login() {
  user=$1
  url_file=$2
  shift 2
  found=0
  for f in "$url_file" "$@"; do
    if exists "$f"; then found=$((found + 1)); fi
  done
  if [ "$found" -eq $(($# + 1)) ]; then
    echo "kept $* and $url_file"
    return
  fi
  if [ "$found" -gt 0 ]; then
    echo "error: $* and $url_file must be created together; delete the ones that exist and rerun" >&2
    exit 1
  fi
  password=$(hex 32)
  for f in "$@"; do
    write "$f" "$password"
  done
  write "$url_file" "postgres://$user:$password@postgres:5432/kronaut"
}

single() {
  if exists "$1"; then
    echo "kept $1"
  else
    write "$1" "$2"
  fi
}

login kronaut migration_database_url postgres_password
login kronaut_app_login database_url postgres_app_password
login kronaut_operator_login operator_database_url postgres_operator_password
# Each file is readable by one container user: Postgres reads the first password, migrate the second.
login kronaut_broker_login broker_database_url postgres_broker_password broker_login_password
single instance_id "$(uuid)"
single kronaut_secret "$(base64_unpadded 32)"
single kek_1 "$(base64_unpadded 32)"
if ! exists backup_recipient; then
  : > "$dir/backup_recipient"
  echo "created backup_recipient (empty)"
fi
if ! exists smtp_password; then
  : > "$dir/smtp_password"
  echo "created smtp_password (empty)"
fi

if [ "$(uname -s)" = Linux ]; then
  docker run --rm --network none -v "$dir:/s" "$HELPER_IMAGE" sh -eu -c '
    cd /s
    for f in *; do
      case "$f" in
        postgres_*) chown "$1:$1" "$f" ;;
        *) chown "$2:$2" "$f" ;;
      esac
      chmod 0400 "$f"
    done
  ' sh "$POSTGRES_UID" "$KRONAUT_UID"
  (umask 022; mkdir -p "$root/data/backups")
  docker run --rm --network none -v "$root/data/backups:/b" "$HELPER_IMAGE" chown "$KRONAUT_UID:$KRONAUT_UID" /b
  echo "set the owner of data/backups"
else
  chmod 0400 "$dir"/*
fi

if ! exists cloudflared_token; then
  rerun="sh $0"
  [ $# -gt 0 ] && rerun="$rerun $1"
  cat <<EOF

Later, in step 3 of the self-hosting guide: paste the Cloudflare tunnel token
(press Enter, then Ctrl-D), then rerun this script to set its owner and mode:
  (umask 077; cat > '$dir/cloudflared_token')
  $rerun
EOF
fi
