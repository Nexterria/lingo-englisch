# Inhalte

## Neue Dateien in `content/practice/`
| Datei | Inhalt |
|---|---|
| `reading.json` | 22 Texte: 8 A1, 6 A2, 4 B1, 2 B2, 2 C1 |
| `listening.json` | 8 Gespräche: 3 A1, 3 A2, 2 B1 |
| `grammar.json` | 26 Themen mit Lücken, Fehlersätzen, Verneinung, Frage, Vergleich |
| `situations.json` | 6 Szenen mit Verzweigungen |
| `collections.json` | 46 Wortfamilien, 29 feste Verbindungen, 22 Phrasal Verbs, 15 Redewendungen |

## Prüfstand
Alles davon hat eine KI geschrieben: `source: "ai"`, `status: "unverified"`. Die App sagt das auf den Seiten dazu. Automatische Tests prüfen nur die Form, zum Beispiel ob jede Musterantwort einer Situation angenommen wird. Ob Übersetzungen und Erklärungen stimmen, muss ein Mensch lesen.

Nach dem Lesen: Fehler in der Datei verbessern und `status` auf `verified` setzen.

## Regeln für Neues
Alltagsnah, höchstens die Wörter der Stufe, keine erfundenen Fakten, keine Bilder von fremden Seiten. Nach jeder Änderung `pnpm test`.
