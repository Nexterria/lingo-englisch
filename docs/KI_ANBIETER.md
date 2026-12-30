# Kostenlose KI-Anbieter

Stand der Recherche: 30.12.2026. Kostenlose Angebote ändern sich oft. Ist eines weg, antwortet automatisch der nächste Anbieter.

Je mehr Schlüssel du einträgst, desto seltener stößt der Chat an ein Limit. Alle Schlüssel sind freiwillig. Pro Anbieter ein Konto, keine Zweitkonten.

## Ohne Konto

In `.env.docker` eintragen: `AI_KEYLESS=kilo,ovh`

| Anbieter | Limit | Quelle |
| --- | --- | --- |
| Kilo | 200 Anfragen pro Stunde je Internetanschluss (laut Verzeichnis) | [Doku](https://kilo.ai/docs/gateway/authentication), [Verzeichnis](https://free-llm.com/provider/kilo-gateway) |
| OVHcloud (Frankreich) | 2 Anfragen pro Minute je Modell, im Test eher weniger | [Doku](https://docs.ovhcloud.com/en/guides/public-cloud/ai-machine-learning/ai-endpoints-capabilities) |

Beide haben am 30.12.2026 im Test auf Persisch geantwortet. Kilo darf Texte an Anbieter geben, die sie speichern und zum Verbessern nutzen.

Für OVHcloud keinen Schlüssel anlegen: Mit Schlüssel kosten die Antworten Geld.

## Mit kostenlosem Konto, ohne Karte

| Anbieter | Schlüssel holen | Variable | Limit | Quelle |
| --- | --- | --- | --- | --- |
| Requesty | [app.requesty.ai/api-keys](https://app.requesty.ai/api-keys) | `REQUESTY_API_KEY` | 200 am Tag, 20 pro Minute | [Doku](https://docs.requesty.ai/features/free-models) |
| Z.ai | [z.ai/manage-apikey](https://z.ai/manage-apikey/apikey-list) | `ZAI_API_KEY` | etwa 1.000 am Tag (laut Verzeichnis) | [Preise](https://docs.z.ai/guides/overview/pricing), [Verzeichnis](https://free-llm.com/provider/z-ai) |
| AIHubMix | [console.aihubmix.com](https://console.aihubmix.com) | `AIHUBMIX_API_KEY` | 100 am Tag, 5 pro Minute | [Verzeichnis](https://free-llm.com/provider/aihubmix) |
| SEA-LION (AI Singapore) | [playground.sea-lion.ai](https://playground.sea-lion.ai), Anmeldung mit Google | `SEALION_API_KEY` | 10 pro Minute | [Doku](https://docs.sea-lion.ai/guides/inferencing/api) |
| Agnes AI | [platform.agnes-ai.com](https://platform.agnes-ai.com) | `AGNES_API_KEY` | etwa 20 pro Minute, Aktionspreis 0 $ | [Preise](https://agnes-ai.com/en/docs/pricing), [Limits](https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/MODEL_CATALOG.md) |
| OrcaRouter | [orcarouter.ai](https://www.orcarouter.ai/), älteres GitHub-Konto verknüpfen | `ORCAROUTER_API_KEY` | 50 am Tag, 10 pro Minute | [Verzeichnis](https://free-llm.com/provider/orcarouter) |
| Runcrate | [runcrate.ai/inference/free](https://www.runcrate.ai/inference/free), Anmeldung mit GitHub (Konto älter als 30 Tage) | `RUNCRATE_API_KEY` | Wochenkontingent, steht im Konto | [Verzeichnis](https://free-llm.com/provider/runcrate) |

„Verzeichnis“ heißt: Die Angabe stammt von free-llm.com, nicht vom Anbieter selbst.

## Kostenlos, aber mit einmaliger Kartenprüfung

| Anbieter | Schlüssel holen | Variable | Limit | Quelle |
| --- | --- | --- | --- | --- |
| Vercel | [vercel.com/ai-gateway](https://vercel.com/ai-gateway) | `VERCEL_AI_API_KEY` | 5 $ Guthaben pro Monat | [Preise](https://vercel.com/docs/ai-gateway/pricing), [Karte](https://vercel.com/docs/ai-gateway/faq) |
| AxForge | [console.axforge.ai](https://console.axforge.ai/) | `AXFORGE_API_KEY` | 3 Mio. Tokens in 30 Tagen | [Verzeichnis](https://free-llm.com/provider/axforge) |

Bei beiden kein Guthaben kaufen und keine automatische Aufladung einschalten, dann bleibt es kostenlos.

## Prüfen, wer antwortet

```bash
docker compose --env-file .env.docker run --rm --build --entrypoint pnpm sentences ai:check
```

Jedes Modell bekommt eine kurze Testfrage. Das verbraucht je Modell eine Anfrage.

## Die alten Anbieter

Groq, Cerebras, Gemini, Mistral, OpenRouter, NVIDIA, Cloudflare und Cohere sind aus, auch wenn ihre Schlüssel noch in `.env.docker` stehen. Einzelne wieder einschalten (sie kommen dann zuletzt dran): `AI_OLD_PROVIDERS=groq,gemini`

## Nicht aufgenommen

- GitHub Models: [eingestellt](https://github.blog/changelog/2026-07-30-github-models-is-now-retired/).
- Hugging Face: [kein freies Guthaben mehr](https://huggingface.co/docs/inference-providers/pricing).
- SambaNova: [nur mit Zahlungsmittel und Guthaben](https://docs.sambanova.ai/docs/en/models/rate-limits).
- Ollama Cloud: [nur noch gegen Bezahlung](https://ollama.com/pricing).
- OpenCode Zen: Die freien Modelle sind [nur für das Programm OpenCode erlaubt](https://opencode.ai/docs/zen).
- Routeway: Betreiber nicht bekannt.

## Datenschutz

Deine Nachrichten gehen an den Anbieter, der gerade antwortet. Kostenlose Zugänge dürfen Texte teils speichern oder zum Training nutzen, manche sitzen außerhalb der EU. Schreib nichts Privates in den Chat.
