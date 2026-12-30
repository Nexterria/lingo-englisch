/**
 * Data sources used by the app. Shown on the "Quellen" page (attribution).
 * Sources with a `key` provide lesson content; the key is stored with every
 * exercise and word (content_sources table). `generated`: made by Lingo's
 * own importer from rules or patterns, so it is never "verified" by itself.
 */
export const SOURCES: readonly {
  key?: string;
  name: string;
  url: string;
  content: string;
  license: string;
  licenseUrl: string;
  note: string;
  commercial?: boolean;
  generated?: boolean;
}[] = [
  {
    key: "own",
    name: "Eigene Inhalte (content/lessons.csv)",
    url: "https://github.com/Nexterria/lingo-englisch/blob/main/content/lessons.csv",
    content: "Von Hand geschriebene Lektionen und Tipps",
    license: "Projektlizenz",
    licenseUrl: "https://github.com/Nexterria/lingo-englisch",
    note: "Mit der Spalte status kannst du geprüfte Zeilen als verified markieren.",
    commercial: true,
  },
  {
    key: "lingo-grammar",
    name: "Lingo-Grammatikregeln",
    url: "https://github.com/Nexterria/lingo-englisch/blob/main/scripts/import/grammar.ts",
    content:
      "Grammatikübungen (Plural, a/an, Simple Past, Steigerung …) aus Regeln und Tabellen, mit persischen Erklärungen",
    license: "Projektlizenz",
    licenseUrl: "https://github.com/Nexterria/lingo-englisch",
    note: "Automatisch erzeugt. Erklärungen sind redaktionell erstellt und noch nicht fachlich geprüft.",
    commercial: true,
    generated: true,
  },
  {
    key: "lingo-pattern",
    name: "Lingo-Satzmuster",
    url: "https://github.com/Nexterria/lingo-englisch/blob/main/scripts/import/sentence-patterns.ts",
    content:
      "Einfache Übungssätze aus Mustern („Where is the …?“ = «… کجاست؟»), jedes Muster nur für passende Wörter",
    license: "Projektlizenz",
    licenseUrl: "https://github.com/Nexterria/lingo-englisch",
    note: "Automatisch erzeugt, nicht fachlich geprüft.",
    commercial: true,
    generated: true,
  },
  {
    key: "ai",
    name: "KI-generiert (ungeprüft)",
    url: "https://github.com/Nexterria/lingo-englisch/blob/main/content/data/ai-sentences.json",
    content:
      "Alltagssätze mit persischer Übersetzung, einmalig von einer KI geschrieben und automatisch auf bekannte Wörter und Länge geprüft",
    license: "Projektlizenz",
    licenseUrl: "https://github.com/Nexterria/lingo-englisch",
    note: "Von keinem Menschen geprüft, kann Fehler enthalten.",
    commercial: true,
    generated: true,
  },
  {
    key: "openjam",
    commercial: true,
    name: "openjam",
    url: "https://github.com/amirj4m/openjam",
    content:
      "Wortschatz A1–C1, persische Bedeutungen, Synonyme (über WordNet), Wortformen, IPA, Aussprache (MP3), Themen",
    license: "MIT",
    licenseUrl: "https://github.com/amirj4m/openjam/blob/main/LICENSE",
    note: "Persische Übersetzungen teilweise KI-erstellt und von Muttersprachlern geprüft (laut Projekt). Basiert auf Princeton WordNet.",
  },
  {
    key: "wiktionary",
    commercial: true,
    name: "Wiktionary (über Wiktextract / kaikki.org)",
    url: "https://kaikki.org/dictionary/rawdata.html",
    content:
      "Persische Übersetzungen englischer Wörter, häufigste Bedeutung zuerst",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://en.wiktionary.org/wiki/Wiktionary:Copyrights",
    note: "Optional: nur wenn die Datei in content/sources/wiktionary/ liegt.",
  },
  {
    name: "FrequencyWords (Hermit Dave)",
    url: "https://github.com/hermitdave/FrequencyWords",
    content:
      "Häufigkeit persischer Wörter in Filmuntertiteln: wählt die im Alltag gebräuchliche Übersetzung",
    license: "CC BY-SA 4.0 (Daten), MIT (Code)",
    licenseUrl: "https://github.com/hermitdave/FrequencyWords",
    note: "Datei content/data/fa-frequency.txt",
  },
  {
    key: "google-translate",
    commercial: true,
    generated: true,
    name: "Google Cloud Translation",
    url: "https://cloud.google.com/translate",
    content: "Maschinelle Übersetzung der Beispielsätze ins Persische",
    license: "Google Cloud Nutzungsbedingungen",
    licenseUrl: "https://cloud.google.com/terms",
    note: "Optional, eigener API-Schlüssel nötig. Maschinelle Übersetzung, nie als geprüft markiert.",
  },
  {
    key: "cefrj",
    commercial: true,
    name: "CEFR-J Vocabulary Profile 1.5",
    url: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    content: "CEFR-Niveau (A1–B2) der Wörter",
    license: "Frei für Forschung und kommerzielle Nutzung mit Quellenangabe",
    licenseUrl: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    note: "Tono Laboratory, Tokyo University of Foreign Studies (TUFS).",
  },
  {
    key: "octanove",
    commercial: true,
    name: "Octanove Vocabulary Profile C1/C2",
    url: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    content: "Zusätzliche C1/C2-Wortlisten (CEFR-J Repository)",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    note: "Nur mit Namensnennung und Share-Alike nutzbar.",
  },
  {
    key: "cefrj-grammar",
    commercial: true,
    name: "CEFR-J Grammar Profile",
    url: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    content: "Grammatikthemen und CEFR-J-Stufen",
    license: "Frei mit Quellenangabe (laut CEFR-J Repository)",
    licenseUrl: "https://github.com/openlanguageprofiles/olp-en-cefrj",
    note: "Tono Laboratory, TUFS. Inhalte als unverified importiert.",
  },
  {
    key: "englishcue",
    commercial: true,
    name: "EnglishCue open datasets",
    url: "https://englishcue.app/datasets",
    content:
      "Unregelmäßige Verben, Phrasal Verbs, Redewendungen, Kollokationen",
    license: "CC BY 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    note: "EnglishCue (englishcue.app), CC BY 4.0.",
  },
  {
    key: "tatoeba",
    commercial: true,
    name: "Tatoeba",
    url: "https://tatoeba.org/en/downloads",
    content:
      "Englisch–persische Satzpaare für den Übersetzungsteil der Lektionen (nur wenn selbst heruntergeladen)",
    license: "CC BY 2.0 FR",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/fr/",
    note: "Sätze von der Tatoeba-Community.",
  },
  {
    name: "Übungen in „Üben“, Situationen und Hefte",
    url: "https://github.com/Nexterria/lingo-englisch/tree/main/content/practice",
    content:
      "Lesetexte, Gespräche, Grammatikübungen, Situationen, Wortfamilien und Wendungen",
    license: "MIT",
    licenseUrl: "https://github.com/Nexterria/lingo-englisch/blob/main/LICENSE",
    note: "Von einer KI geschrieben und noch nicht von einem Menschen geprüft.",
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
];
