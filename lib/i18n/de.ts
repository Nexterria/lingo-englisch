/**
 * German UI texts. Same keys as fa.ts. Learning content (English) and the
 * Persian explanations live in the database, not here.
 */
export const de = {
  appName: "Lingo",
  appDescription: "Englisch lernen mit kurzen Lektionen und täglicher Übung",

  landing: {
    title:
      "Lerne Englisch Schritt für Schritt – mit kurzen Lektionen und täglicher Übung.",
    start: "Jetzt lernen",
  },

  nav: {
    learn: "Lernen",
    quests: "Ziele",
    shop: "Shop",
    admin: "Inhalte verwalten",
    menu: "Menü",
  },

  courses: {
    title: "Kurse",
    empty:
      "Noch keine Kurse. Lege Inhalte in content/lessons.csv an und führe „pnpm db:seed“ aus.",
  },

  learn: {
    back: "Zurück zu den Kursen",
    continue: "Weiter",
    start: "Start",
    level: "Niveau",
  },

  progress: {
    points: "Punkte",
    hearts: "Herzen",
  },

  quests: {
    title: "Ziele",
    subtitle: "Sammle Punkte und erreiche deine Ziele.",
    viewAll: "Alle",
    earnXp: (value: string) => `${value} Punkte sammeln`,
  },

  shop: {
    title: "Shop",
    subtitle: "Tausche deine Punkte ein.",
    refillHearts: "Herzen auffüllen",
    full: "voll",
  },

  lesson: {
    selectMeaning: "Wähle die richtige Bedeutung",
    check: "Prüfen",
    next: "Weiter",
    retry: "Nochmal",
    continue: "Weiter",
    practiceAgain: "Nochmal üben",
    correct: "Richtig!",
    wrong: "Leider falsch.",
    finished: "Super! Lektion geschafft.",
    totalXp: "Punkte gesamt",
    heartsLeft: "Herzen übrig",
    listen: "Anhören",
    explanation: "توضیح",
  },

  modals: {
    exitTitle: "Warte, geh nicht!",
    exitText: "Du bist dabei, die Lektion zu verlassen. Bist du sicher?",
    keepLearning: "Weiterlernen",
    endSession: "Lektion beenden",
    heartsTitle: "Keine Herzen mehr!",
    heartsText:
      "Wiederhole alte Lektionen, um Herzen zu sammeln, oder kaufe sie im Shop mit Punkten.",
    toShop: "Zum Shop",
    noThanks: "Nein, danke",
    practiceTitle: "Übungslektion",
    practiceText:
      "In Übungslektionen sammelst du Herzen und Punkte. Du kannst dabei keine Herzen verlieren.",
    understood: "Verstanden",
  },

  errors: {
    generic: "Etwas ist schiefgelaufen. Bitte versuche es nochmal.",
  },
} as const;
