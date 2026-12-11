#!/bin/sh
# Restores a dump made by scripts/db-backup.sh. This REPLACES the current
# database content (content and learning progress) with the dump.
#
#   scripts/db-restore.sh /mnt/nvme/backups/lingo/lingo-2026-12-11-033000.dump
set -eu

cd "$(dirname "$0")/.."
ENV_FILE=.env.docker
FILE="${1:?Usage: scripts/db-restore.sh <file.dump>}"
[ -f "$FILE" ] || { echo "No file: $FILE" >&2; exit 1; }

echo "This replaces the database with: $FILE"
printf "Type 'ja' to continue: "
read -r answer
[ "$answer" = "ja" ] || { echo "Cancelled."; exit 1; }

# first a safety dump of the current state
scripts/db-backup.sh

docker compose --env-file "$ENV_FILE" exec -T db \
  pg_restore -U lingo -d lingo --clean --if-exists --no-owner < "$FILE"
echo "Restored. Restart the app: docker compose --env-file $ENV_FILE restart app"
