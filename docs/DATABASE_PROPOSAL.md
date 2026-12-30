# Datenbank

## Neue Tabellen
| Tabelle | Zweck |
|---|---|
| `exercise_attempts` | jede Antwort: Fertigkeit, Art, Thema, Wort, richtig oder falsch, Zeit |
| `word_notes` | Wörterheft mit eigenem Beispiel und Sammlung |
| `diary_entries` | Tagebuch, ein Eintrag pro Tag, mit Korrekturen |
| `user_achievements` | erreichte Erfolge |
| `ai_exercises` | behaltene KI-Übungen, immer `unverified` |

## Bewusst nicht angelegt
- `skill_progress`, `xp_transactions`: lassen sich aus den Antworten und `daily_activity` berechnen.
- `mistakes`: `user_mistakes` gab es schon und nimmt jetzt auch Fehler aus Übungen und Tagebuch auf.
- `situations`, `word_families`: feste Inhalte, sie liegen als Dateien im Projekt.
- `conversation_*`: `chat_messages` und `mission_runs` reichen.

## Warum ohne Verweis auf Lektionen
Jeder Import ersetzt Kurse, Lektionen und Wörter. Persönliche Tabellen speichern deshalb das englische Wort oder den Namen des Themas, nie eine Nummer aus den Inhalten. So bleiben sie beim Import unberührt.

## Umstellung
1. `pnpm db:setup` startet zuerst `scripts/migrate.ts`.
2. Eine Datenbank aus der Zeit von `drizzle-kit push` wird an ihren Tabellen erkannt. Was sie schon enthält, wird als erledigt vermerkt.
3. Danach laufen nur die neueren Dateien aus `drizzle/`. Migration 0003 legt nur Neues an und löscht nichts.
4. Schemaänderungen: `db/schema.ts` ändern, `pnpm db:generate`, die SQL-Datei lesen, mit ins Git.

`pnpm db:push` bitte nicht mehr gegen die echte Datenbank verwenden.

## Sicherung
- `scripts/db-backup.sh`: ganze Datenbank.
- `pnpm progress:backup`: Fortschritt als Datei, jetzt mit allen persönlichen Tabellen, auch Chat-Fehlern und Tagebuch. Diese Datei gehört nicht ins Git.
