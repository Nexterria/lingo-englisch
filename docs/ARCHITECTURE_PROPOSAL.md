# Aufbau

Kein großer Umbau. Die neuen Bereiche liegen in eigenen Ordnern, die alten Dateien bleiben, wo sie sind.

| Bereich | Ort |
|---|---|
| Lernlogik ohne Datenbank (getestet) | `lib/practice/` |
| Inhalte als Daten | `content/practice/*.json` |
| Abfragen | `db/practice.ts`, `db/stats.ts`, `db/unit-tests.ts` |
| Schreibende Aktionen | `actions/practice.ts`, `actions/notebook.ts`, `actions/tutor.ts` |
| Seiten mit Menü | `app/(main)/` |
| Übungsrunden ohne Ablenkung | `app/(session)/` |
| Eine Übungsrunde für alles | `components/practice/session.tsx` |
| Wiederholung | `lib/srs.ts`, `db/word-reviews.ts`, `db/reviews.ts` |
| KI | `lib/ai/` |

## Regeln
- Eine Übung ist ein Datensatz vom Typ `PracticeItem`: Auswahl, Reihenfolge, Diktat, Fehlersuche, Nachsprechen. Eine neue Übungsart braucht einen Typ und eine kleine Komponente.
- Jede Antwort läuft über `answerPractice` oder `logExercise` und landet in `exercise_attempts`.
- Statistik und Empfehlungen werden daraus berechnet und nirgends zusätzlich gespeichert.
- Kein neues Paket, kein neuer Dienst.
