# KI-Lehrer

Die KI ist eine Zugabe. Ohne Schlüssel fehlen nur Chat, Missionen, Tagebuch-Korrektur und KI-Übungen.

| Art | Aufgabe |
|---|---|
| Mein Tutor | erklärt die schwächsten Themen und stellt kleine Aufgaben |
| Schreib-Coach | korrigiert, erklärt, schlägt natürlichere Sätze vor |
| Sprech-Coach | kurzes Gespräch, liest Antworten vor, Mikrofon mit HTTPS |
| Grammatik erklären | erklärt die Regel an genau einem Satz |
| Gespräch, Korrigieren, Übersetzen, Fragen | wie bisher |

## Was die KI erfährt
Stufe, bis zu 80 gelernte Wörter und die drei schwächsten Themen (`lib/ai/learner.ts`), dazu der Chatverlauf. Bei Übersetzen und Fragen nur der Verlauf. Ein Tagebucheintrag geht erst an den Anbieter, wenn man auf „Korrigieren“ tippt.

## KI-Übungen
Die KI schreibt fünf Lückensätze. `readAiExercises` wirft alles weg, was formal nicht passt. Gespeichert wird nur, was man behält, und es bleibt `unverified`.

## Grenzen
Kostenlose Anbieter dürfen Texte teils zum Training nutzen. Das steht im Chat und im Tagebuch. Antworten können falsch sein: Eine falsche Korrektur lässt sich im Fehlerheft entfernen.
