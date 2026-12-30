# Komponenten

Pro Zweck eine Komponente in `components/ui/`.

| Komponente | Zweck | Hinweise |
|---|---|---|
| `Button` | Aktion | `primary` einmal pro Ansicht für den nächsten Schritt, `default` sonst, `ghost` für Leises, `danger` zum Löschen |
| `Card` | Fläche | `as` für die passende HTML-Art |
| `TileLink` | Karte, die wohin führt | Zeichen, Titel, eine Zeile, optional Fortschritt |
| `Section` | Abschnitt mit Überschrift | |
| `Page`, `PageHeader` | Seitenrahmen, Titel, Zurück | auf jeder Seite gleich |
| `Badge` | kurzer Zustand | nie die einzige Information: immer mit Text |
| `Progress` | Balken | braucht `aria-label`, füllt in RTL richtig |
| `StatTile` | eine Zahl | nur gespeicherte Werte |
| `EmptyState` | noch nichts da | sagt warum und was als Nächstes geht |
| `fieldClass`, `chipClass` | Eingabefeld, runde Auswahl | |
| `Dialog`, `Sheet`, `Toast` | Rückfrage, Tafel, kurze Meldung | |
| `PracticeSession` | Übungsrunde | Kopf mit Fortschritt, Aufgabe, Rückmeldung unten |

## Beispiel
```tsx
<TileLink href="/practice" emoji="💪" title="Üben" badge={<Badge>A1</Badge>} />
```

## Sprache und Richtung
Texte für neue Bereiche stehen in `lib/i18n/practice.ts`, deutsch und persisch nebeneinander. Englisch bekommt `dir="ltr" lang="en"`, Persisch `dir="rtl" lang="fa"`, gemischter Text geht über `MixedText`. Abstände mit `ms`/`me` statt links/rechts.
