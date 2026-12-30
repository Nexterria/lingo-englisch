# Bestandsaufnahme (Stand 30.12.2026)

## Was es gibt
- **Technik:** Next.js 16, React 19, TypeScript, Tailwind 3.4, Drizzle, Postgres 18, Docker Compose auf dem Raspberry Pi 5. Ein Nutzer, kein Login in der App selbst.
- **Inhalte:** etwa 7.000 Wörter, Lektionen A1 bis C1, 26 Grammatikthemen, Nachschlagewerk mit 20.436 Wörtern und 880 Wendungen.
- **Seiten vor dem Umbau:** Lernen, Kurse, Grammatik, Vokabel-Quiz, Wiederholung, Wörterbuch, KI-Chat, Missionen, Spiele, Stadt, Ziele, Shop, Einstellungen, Quellen, Verwaltung.

## Befunde
| Nr. | Befund | Schwere | Stand |
|---|---|---|---|
| 1 | Einzelne Antworten wurden nicht gespeichert, nur Punkte pro Tag. Schwächen und Lernzeit waren nicht messbar. | hoch | behoben: `exercise_attempts` |
| 2 | Tabellen kamen über `drizzle-kit push`, ohne Protokoll der Änderungen. | hoch | behoben: `scripts/migrate.ts` |
| 3 | Lesen, Hörverstehen und Sprechen hatten keinen eigenen Bereich. | hoch | behoben: „Üben“ |
| 4 | Nur 2 von 26 Grammatikthemen hatten verknüpfte Übungen. | hoch | behoben: 5 Lücken und 3 Fehlersätze je Thema. Die alten Lektionsübungen sind weiter nicht verknüpft. |
| 5 | Persönliche Tabellen (Fehler, Missionen, Spiele) fehlten in der Datei-Sicherung des Imports. | hoch | behoben: `OWN_TABLES` in `scripts/seed.ts` |
| 6 | Die Startseite zeigte keinen Überblick, das Menü war überfüllt. | mittel | behoben |
| 7 | Farben teils fest im Code statt aus dem Designsystem, grauer Text ohne Abstufung. | mittel | behoben (Verwaltung ausgenommen) |
| 8 | KI-geprüfte Bedeutungen in B1 bis C1 sind nicht vollständig von Menschen gelesen. | mittel | offen |
| 9 | Kein HTTPS im Heimnetz: Browser sperren dort das Mikrofon. | mittel | offen, siehe `LEARNING_SYSTEM.md` |

## Tests
Die reine Lernlogik ist mit Tests abgedeckt (`pnpm test`). Datenbankabfragen und Seiten haben keine automatischen Tests. Sie wurden im Browser an einer Kopie der Datenbank geprüft.
