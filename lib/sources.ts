/** Data sources used by the app. Shown on the "Quellen" page (attribution). */
export const SOURCES = [
  {
    name: "openjam",
    url: "https://github.com/amirj4m/openjam",
    content:
      "Wortschatz A1–C1, persische Bedeutungen, Synonyme (über WordNet), Wortformen, IPA, Aussprache (MP3), Themen",
    license: "MIT",
    licenseUrl: "https://github.com/amirj4m/openjam/blob/main/LICENSE",
    note: "Persische Übersetzungen teilweise KI-erstellt und von Muttersprachlern geprüft (laut Projekt). Basiert auf Princeton WordNet.",
  },
  {
    name: "CEFR-J Vocabulary Profile 1.5",
    url: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    content: "CEFR-Niveau (A1–B2) der Wörter",
    license: "Frei für Forschung und kommerzielle Nutzung mit Quellenangabe",
    licenseUrl: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    note: "Tono Laboratory, Tokyo University of Foreign Studies (TUFS).",
  },
  {
    name: "EnglishCue open datasets",
    url: "https://englishcue.app/datasets",
    content:
      "Unregelmäßige Verben, Phrasal Verbs, Redewendungen, Kollokationen",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    note: "EnglishCue (englishcue.app), CC BY 4.0.",
  },
  {
    name: "Tatoeba",
    url: "https://tatoeba.org/en/downloads",
    content:
      "Englisch–persische Satzpaare für „Sätze übersetzen“ (nur wenn selbst heruntergeladen)",
    license: "CC BY 2.0 FR",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/fr/",
    note: "Sätze von der Tatoeba-Community.",
  },
  {
    name: "emojibase",
    url: "https://emojibase.dev",
    content: "Namen der Emoji, um Wörtern Bilder zuzuordnen",
    license: "MIT",
    licenseUrl: "https://github.com/milesj/emojibase/blob/master/LICENSE",
    note: "Die Emoji selbst zeichnet die Schrift deines Geräts.",
  },
  {
    name: "Vazirmatn",
    url: "https://github.com/rastikerdar/vazirmatn",
    content: "Schriftart",
    license: "SIL Open Font License 1.1",
    licenseUrl: "https://github.com/rastikerdar/vazirmatn/blob/master/OFL.txt",
    note: "",
  },
  {
    name: "sanidhyy/duolingo-clone",
    url: "https://github.com/sanidhyy/duolingo-clone",
    content: "Ursprünglicher Programmcode der App",
    license: "MIT",
    licenseUrl: "https://github.com/sanidhyy/duolingo-clone/blob/main/LICENSE",
    note: "Nicht mit Duolingo verbunden.",
  },
] as const;
