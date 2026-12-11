# Datenbank auf die zweite NVMe legen

Ziel: PostgreSQL speichert seine Daten auf der bisher ungenutzten zweiten
NVMe (`/dev/nvme1n1`). Die Backups liegen auf der anderen Platte
(`/mnt/nvme`), damit ein Plattenausfall nicht beides trifft.

Ohne Einstellung ändert sich nichts: Die Datenbank bleibt im Docker-Volume
`lingo_db-data`. Der Speicherort wird nur über `LINGO_DB_DIR` in
`.env.docker` gewählt.

> **Achtung:** Schritt 2 (Formatieren) löscht alles auf der Platte. Führe
> ihn nur aus, wenn Schritt 1 zeigt, dass die Platte leer ist.

## 1. Prüfen, ob die Platte wirklich leer ist

```bash
lsblk -f /dev/nvme1n1          # keine Partitionen, kein FSTYPE, kein MOUNTPOINT
sudo blkid /dev/nvme1n1*       # keine Ausgabe = keine Dateisysteme
sudo wipefs -n /dev/nvme1n1    # -n zeigt nur an, löscht nichts
findmnt | grep nvme1n1         # keine Ausgabe = nicht eingehängt
```

Steht dort ein Dateisystem oder eine Partition, **stopp**: Erst klären, was
darauf ist.

## 2. Partitionieren und formatieren (nur wenn leer)

```bash
sudo parted -s /dev/nvme1n1 mklabel gpt mkpart ssd2 ext4 0% 100%
sudo mkfs.ext4 -L ssd2 /dev/nvme1n1p1
```

## 3. Dauerhaft einhängen (per UUID, mit `nofail`)

```bash
sudo mkdir -p /mnt/ssd
sudo blkid -s UUID -o value /dev/nvme1n1p1          # UUID kopieren
sudo cp /etc/fstab /etc/fstab.bak
echo 'UUID=<die-UUID> /mnt/ssd ext4 defaults,noatime,nofail 0 2' | sudo tee -a /etc/fstab
sudo systemctl daemon-reload
sudo mount -a && findmnt /mnt/ssd
```

`nofail` sorgt dafür, dass der Pi auch ohne die Platte startet. Damit Docker
dann nicht in einen leeren Ordner auf der SD-Karte schreibt, startet Docker
nur, wenn die Platte eingehängt ist:

```bash
sudo systemctl edit docker
# einfügen und speichern:
# [Unit]
# RequiresMountsFor=/mnt/ssd
```

## 4. Datenbank umziehen

```bash
cd ~/lingo-englisch
mkdir -p /mnt/ssd/lingo/postgres /mnt/nvme/backups/lingo

# a) Sicherung der aktuellen Datenbank
echo 'LINGO_DB_BACKUP_DIR=/mnt/nvme/backups/lingo' >> .env.docker
scripts/db-backup.sh

# b) App und Datenbank anhalten (KEIN "down -v")
docker compose --env-file .env.docker stop app db

# c) neuen Speicherort eintragen und Datenbank neu starten (leer)
echo 'LINGO_DB_DIR=/mnt/ssd/lingo/postgres' >> .env.docker
docker compose --env-file .env.docker up -d db

# d) Sicherung einspielen (fragt nach "ja")
scripts/db-restore.sh /mnt/nvme/backups/lingo/lingo-<datum>.dump

# e) App starten und prüfen
docker compose --env-file .env.docker up -d --build app
du -sh /mnt/ssd/lingo/postgres
```

Prüfe in der App, ob dein Lernstand da ist. Das alte Volume `lingo_db-data`
bleibt unangetastet als Rückfallebene.

**Zurück zum alten Stand:** Zeile `LINGO_DB_DIR=…` in `.env.docker`
auskommentieren, dann `docker compose --env-file .env.docker up -d`.

Das alte Volume erst nach einigen Wochen und nur von Hand löschen:
`docker volume rm lingo_db-data`.

## 5. Tägliches Backup

```bash
crontab -e
# einfügen:
30 3 * * * /home/reza/lingo-englisch/scripts/db-backup.sh >> /mnt/nvme/backups/lingo/backup.log 2>&1
```

Das Skript behält die 14 neuesten Sicherungen (`KEEP=30` für mehr).

## Hintergrund

- Ab dem Image `postgres:18` liegt das Datenverzeichnis unter
  `/var/lib/postgresql/18/docker`, eingehängt wird `/var/lib/postgresql`
  ([docker-library/postgres#1259](https://github.com/docker-library/postgres/pull/1259)).
  Deshalb zeigt `LINGO_DB_DIR` auf diesen Ordner.
- Die Datenbank hat keinen Port nach außen; nur der App-Container erreicht sie.
