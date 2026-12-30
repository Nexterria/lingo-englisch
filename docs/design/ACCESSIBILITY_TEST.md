# Prüfung der Barrierefreiheit

## Kontrast (aus den Farbwerten berechnet)
Ziel: 4,5 für Text, 3 für Ränder von Eingabefeldern. Geprüft wurden 16 Farbpaare je Thema. Vier Werte lagen darunter und wurden angehoben:

| Farbe | vorher | nachher |
|---|---|---|
| Erfolg auf dem Seitengrund, hell | 4,2 | 5,0 |
| Fehler auf Karte, dunkel | 4,3 | 5,2 |
| Rand von Eingabefeldern, hell | 1,7 | 3,3 |
| Rand von Eingabefeldern, dunkel | 2,7 | 3,5 |

## Bedienung
- Fortschrittsbalken nennen Namen und Wert. Vorher fehlte der Wert.
- Lektionen im Lernpfad sind ein Link mit Namen statt eines Knopfs in einem Link.
- Menü: Pfeiltasten, Escape schließt und gibt den Fokus zurück.
- Zustände stehen immer auch als Text oder Zeichen da, nicht nur als Farbe.
- Bewegung ist bei `prefers-reduced-motion` aus.

Nicht geprüft: ein echter Bildschirmleser.
