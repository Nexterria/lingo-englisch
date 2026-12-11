#!/bin/sh
# Saves the whole Lingo database (content and learning progress) as a dump.
#
#   scripts/db-backup.sh            dump to LINGO_DB_BACKUP_DIR
#   KEEP=30 scripts/db-backup.sh    keep the 30 newest dumps (default 14)
#
# LINGO_DB_BACKUP_DIR comes from the environment or from .env.docker,
# default ~/lingo-backups/db. Put it on another disk than the database.
# Daily at 03:30 via cron (crontab -e):
#   30 3 * * * /home/reza/lingo-englisch/scripts/db-backup.sh >> /home/reza/lingo-backups/db-backup.log 2>&1
set -eu

cd "$(dirname "$0")/.."
ENV_FILE=.env.docker

from_env_file() {
  [ -f "$ENV_FILE" ] && sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1 || true
}

DIR="${LINGO_DB_BACKUP_DIR:-$(from_env_file LINGO_DB_BACKUP_DIR)}"
DIR="${DIR:-$HOME/lingo-backups/db}"
KEEP="${KEEP:-14}"

mkdir -p "$DIR"
FILE="$DIR/lingo-$(date +%Y-%m-%d-%H%M%S).dump"

# custom format (-Fc): compressed, restore with scripts/db-restore.sh
docker compose --env-file "$ENV_FILE" exec -T db \
  pg_dump -U lingo -d lingo -Fc > "$FILE.part"
mv "$FILE.part" "$FILE"
echo "Backup: $FILE ($(du -h "$FILE" | cut -f1))"

# keep only the newest $KEEP dumps
ls -1t "$DIR"/lingo-*.dump 2>/dev/null | tail -n +"$((KEEP + 1))" |
  while read -r old; do rm -f "$old"; done
