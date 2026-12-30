# Lernsystem

## Fertigkeiten
Sechs Fertigkeiten werden getrennt gezählt: Wortschatz, Grammatik, Lesen, Hören, Schreiben, Sprechen. Die Prozentzahl ist der Anteil richtiger Antworten unter den letzten 50. Ohne Antworten steht dort keine Zahl. Erkennen und selbst Benutzen werden getrennt ausgewiesen.

## Grammatikbaum
- **Gesperrt:** Ein Thema davor ist noch nicht geübt (mindestens 5 Antworten, 60 % richtig). Nachlesen geht trotzdem.
- **Offen**, **Geübt**.
- **Sicher:** mindestens 8 Antworten an 2 verschiedenen Tagen und 80 % der letzten 10 richtig. Eine gute Runde reicht nie.

## Bekannte Wörter
Diktat, Nachsprechen und Satzbau nehmen nur Sätze aus fertigen Lektionen. Lesetexte und Gespräche sind frei geschrieben. Dort zeigt die App, wie viele Wörter eines Textes neu sind.

## Situationen
Die Antwort wird mit erwarteten Ausdrücken verglichen, kleine Tippfehler zählen nicht. Geprüft wird, ob man verstanden würde. Grammatikfehler erkennt diese Prüfung nicht. Ist die App unsicher, bietet sie drei Antworten an.

## Sprechen
- Erkennung über die Web Speech API: Chrome, Edge und Safari ([MDN](https://developer.mozilla.org/docs/Web/API/SpeechRecognition), [caniuse](https://caniuse.com/speech-recognition)). Je nach Browser geht der Ton an einen Server des Herstellers.
- Das Mikrofon gibt es nur auf sicheren Seiten ([MDN](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia)). Über `http://` im Heimnetz bewertet man sich selbst.
- Weg zu HTTPS ohne Portfreigabe: `tailscale serve` auf dem Pi. Das ist nicht eingerichtet.
- Es gibt keine Aussprachenote. Gemessen wird nur, ob der Satz verstanden wurde.

## Wiederholung: SM-2 oder FSRS
Geprüft wurde [`ts-fsrs`](https://www.npmjs.com/package/ts-fsrs) 6.0.1: MIT-Lizenz, etwa 850 kB entpackt, eine Abhängigkeit, Node ab 24 ([Quelltext](https://github.com/open-spaced-repetition/ts-fsrs)).

**Entscheidung: vorerst beim vorhandenen SM-2 bleiben.** FSRS spielt seinen Vorteil mit einem Verlauf vieler Antworten aus. Den gab es bisher nicht, er entsteht erst jetzt.

Plan für einen Wechsel, sinnvoll ab etwa 1.000 Wiederholungen:
1. Neue Spalten `stability` und `difficulty` in `reviews` und `user_mistakes`, alte Spalten bleiben.
2. Startwerte: Stabilität aus `interval_days`, Schwierigkeit aus `ease`. Fälligkeiten bleiben unverändert.
3. Nur `lib/srs.ts` bekommt eine zweite Berechnung mit gleicher Schnittstelle.
4. Zurück geht jederzeit, weil die alten Spalten weitergeführt werden.
