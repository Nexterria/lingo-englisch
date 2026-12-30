# Designsystem

Die Werte stehen in `app/globals.css` (Variablen) und `tailwind.config.ts` (Namen). In Komponenten nur diese Namen verwenden, keine festen Farben. Ausnahme: `app/admin`.

## Farben
| Name | Zweck |
|---|---|
| `brand`, `lingo-primary` | Jade, die eine Hauptfarbe: nächster Schritt, Auswahl, Fortschritt |
| `lingo-gold` | Safran: Serie, Punkte, Belohnung |
| `lingo-success`, `lingo-danger`, `lingo-info` | Rückmeldung, je mit `Soft` (Fläche) und `Foreground` (Text darauf) |
| `background`, `card`, `muted`, `popover` | Flächenebenen |
| `foreground`, `muted-foreground` | Text, Nebentext |
| `--skill-*` | nur für das Wochendiagramm |

**Hell:** warmer, fast weißer Grund, weiße Karten. **Dunkel:** Anthrazit, jede Ebene etwas heller, gedämpfte Farben. Die Wahl steht im Cookie `lingo-theme`.

## Schrift
Vazirmatn (SIL Open Font License, [Quelle](https://github.com/rastikerdar/vazirmatn)), lokal eingebunden. Grundgröße 17 px, Zeilenhöhe 1,75. Überschriften `font-extrabold`, keine Großbuchstaben-Schrift.

## Maße
- Abstände: Tailwind-Skala, zwischen Karten 4, zwischen Abschnitten 10.
- Radien: `rounded-xl` für Knöpfe und Felder, `rounded-2xl` für Karten.
- Schatten: `shadow-card`, `shadow-float`.
- Rahmen: 1 px. Knöpfe haben unten 3 px, daran erkennt man sie.
- Seitenbreite: 960 px (`Page`), Übungen 672 px.
- Umbrüche: 640, 1024, 1280 px. Geprüft bei 390, 768 und 1440 px.
- Tippziele: mindestens 44 px.

## Zustände und Bewegung
Hover hellt die Fläche auf, Fokus zeigt einen Ring, deaktiviert ist halb durchsichtig. Bewegung nur mit CSS und kurz (`page-in`, `rise-in`, `pop-in`). Bei `prefers-reduced-motion` ist sie aus.
