# Umsetzung

Alle Phasen wurden auf Wunsch in einem Zug umgesetzt.

| Phase | Fertig, wenn | Stand |
|---|---|---|
| 1 Stabilisieren | jede Antwort gespeichert, Migrationen, Sicherung vollständig | fertig |
| 2 Lesen, Hören, Grammatik | alle Bereiche ohne KI nutzbar | fertig |
| 3 Situationen | 3 Szenen je A1 und A2, Verzweigungen, Hilfe | fertig |
| 4 Sprechen | Erkennung, Aufnahme oder Selbsteinschätzung, nie eine kaputte Seite | fertig; Erkennung und Aufnahme brauchen HTTPS |
| 5 KI-Lehrer | vier neue Arten, Empfehlungen, Übungen zum Behalten | fertig |
| 6 Hefte | sieben Hefte, Fehler kommen in die Wiederholung | fertig |
| 7 Design | Startseite, Pfad, Übung, Statistik, hell und dunkel, drei Breiten | fertig, siehe `docs/design/` |
| 8 Wiederholung, Belohnung, Pi, Sicherung | FSRS geprüft, Wiederherstellung getestet | fertig |

## Auf dem Pi
```bash
cd ~/lingo-englisch
git pull
docker compose --env-file .env.docker run --rm --build setup   # nur wenn Inhalte oder Schema geändert
docker compose --env-file .env.docker up -d --build
```
