#!/bin/sh
set -eu

HELPER_IMAGE=alpine:3.24.2@sha256:294b683cb724975bec92580e1e685676bd4b50bda910ddb8c51d4cabeaec77e6
POSTGRES_UID=70
KRONAUT_UID=65532

root=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
dir=$root/secrets
rerun="sh $0"
new_media_key=no
for argument; do
  case "$argument" in
    --new-media-key) new_media_key=yes ;;
    -*)
      echo "error: unknown option $argument" >&2
      exit 1
      ;;
    *)
      dir=$argument
      rerun="sh $0 $argument"
      ;;
  esac
done

umask 077
mkdir -p "$dir"
chmod 700 "$dir"
dir=$(CDPATH='' cd -- "$dir" && pwd)

exists() {
  [ -e "$dir/$1" ]
}

# Under another name first: a full disk would leave a part of a secret, and the next run would keep it as a good one.
write() {
  if ! { printf '%s\n' "$2" > "$dir/.new" && mv "$dir/.new" "$dir/$1"; }; then
    rm -f "$dir/.new"
    echo "error: cannot write $1. Is the disk full?" >&2
    exit 1
  fi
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

# A version is never replaced or removed: files and kept backups may still need it.
add_media_key=$(cat <<'EOF'
  IFS= read -r key || [ -n "$key" ]
  cd "$1"
  newest=$(ls | grep -E "^[1-9][0-9]{0,8}$" | sort -n | tail -n 1)
  if [ -n "$newest" ] && [ "$2" = no ]; then
    echo "kept media_keys"
    exit
  fi
  version=$((${newest:-0} + 1))
  umask 077
  if ! { printf "%s\n" "$key" > .new && mv .new "$version"; }; then
    rm -f .new
    echo "error: cannot write media_keys/$version. Is the disk full?" >&2
    exit 1
  fi
  echo "created media_keys/$version"
EOF
)

# On Linux an earlier run gave the folder to the container user, so only a container can look into it.
media_key() {
  mkdir -p "$dir/media_keys"
  # The key goes in through a pipe, so it never shows in a list of processes.
  if [ "$(uname -s)" = Linux ]; then
    base64_unpadded 32 | docker run --rm -i --network none -v "$dir/media_keys:/k" "$HELPER_IMAGE" \
      sh -eu -c "$add_media_key" sh /k "$new_media_key"
  else
    base64_unpadded 32 | sh -eu -c "$add_media_key" sh "$dir/media_keys" "$new_media_key"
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
made=$(media_key)
echo "$made"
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
        *) chown -R "$2:$2" "$f" ;;
      esac
      if [ -d "$f" ]; then
        chmod 0500 "$f"
        find "$f" -type f -exec chmod 0400 {} +
      else
        chmod 0400 "$f"
      fi
    done
  ' sh "$POSTGRES_UID" "$KRONAUT_UID"
  (umask 022; mkdir -p "$root/data/backups")
  docker run --rm --network none -v "$root/data/backups:/b" "$HELPER_IMAGE" chown "$KRONAUT_UID:$KRONAUT_UID" /b
  echo "set the owner of data/backups"
else
  chmod 0400 "$dir"/*
  chmod 0700 "$dir/media_keys"
  chmod 0400 "$dir/media_keys"/*
fi

case $made in
  created*)
    cat <<EOF

Copy the secrets to the safe place again (step 2 of the self-hosting guide).
Without the new media key, no photo or video opens any more.
EOF
    ;;
esac

if ! exists cloudflared_token; then
  cat <<EOF

Later, in step 3 of the self-hosting guide: paste the Cloudflare tunnel token
(press Enter, then Ctrl-D), then rerun this script to set its owner and mode:
  (umask 077; cat > '$dir/cloudflared_token')
  $rerun
EOF
fi
