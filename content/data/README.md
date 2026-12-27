# content/data

- `wiktionary-en-fa.json`: English words with their Persian translations,
  most common meaning first. Extracted from the English Wiktionary via
  Wiktextract (https://kaikki.org/dictionary/rawdata.html, dump of
  2026-10-01): the English dictionary (translation tables) and, read the
  other way round, the Persian dictionary (Persian words with English
  meanings). Wiktionary content is licensed under CC BY-SA 4.0
  (https://en.wiktionary.org/wiki/Wiktionary:Copyrights); this file is
  under the same license. Rebuild: see `scripts/import/wiktionary.ts`.
- `fa-frequency.txt`: the 50,000 most frequent Persian words in film
  subtitles (OpenSubtitles 2018), from FrequencyWords by Hermit Dave
  (https://github.com/hermitdave/FrequencyWords), content licensed under
  CC BY-SA 4.0. Used to prefer Persian words in everyday use.
