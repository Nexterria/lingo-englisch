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
    grammar: "Grammatik",
    review: "Wiederholen",
    settings: "Einstellungen",
    quests: "Ziele",
    shop: "Shop",
    words: "Wörter",
    sources: "Quellen",
    admin: "Inhalte verwalten",
    menu: "Menü",
    theme: "Erscheinungsbild",
    themeLight: "Hellmodus",
    themeDark: "Dunkelmodus",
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
    lessonsDone: (done: string, total: string) =>
      `${done} von ${total} Lektionen`,
    emptyLevel: "Für dieses Niveau gibt es noch keine Lektionen.",
    tips: "Tipps",
    previousTip: "Zurück",
    nextTip: "Weiter",
    tipCounter: (current: string, total: string) => `${current} von ${total}`,
  },

  words: {
    lookup: "Nachschlagen",
    title: "Wörterbuch",
    subtitle: "Englische Wörter mit Aussprache und persischer Bedeutung.",
    search: "Wort suchen (Englisch oder Persisch) …",
    allLevels: "Alle Niveaus",
    allTopics: "Alle Themen",
    empty:
      "Keine Wörter gefunden. Führe „pnpm content:import“ und „pnpm db:seed“ aus.",
    play: "Aussprache anhören",
    more: "Mehr laden",
    count: (n: string) => `${n} Wörter`,
    addToReview: "Zur Wiederholung hinzufügen",
    addedToReview: "Zur Wiederholung hinzugefügt",
  },

  review: {
    title: "Wiederholen",
    subtitle:
      "Übe fällige Wörter und Aufgaben. Falsche Antworten kommen wieder.",
    chooseWord: "Welches englische Wort bedeutet:",
    empty: "Alles wiederholt! Im Moment sind keine Karten fällig.",
    finished: "Wiederholungsrunde geschafft.",
  },

  settings: {
    title: "Einstellungen",
    dailyGoal: "Tagesziel",
    skipListening: "Hörübung überspringen",
    skipListeningDescription:
      "Ohne Ton wird die Aufgabe als normale Wortauswahl angezeigt.",
    voice: "Stimme",
    voiceDescription:
      "Diese Stimme spricht überall in der App. Automatisch wird die natürlichste weibliche englische Stimme deines Geräts gewählt.",
    voiceAuto: "Automatisch (empfohlen)",
    voiceTest: "Anhören",
    voiceNone:
      "Dein Browser hat keine englische Stimme. Es werden Audiodateien abgespielt.",
    voiceTip:
      "Tipp: Natürlichere Stimmen gibt es im Edge-Browser („Natural“) oder auf dem iPhone unter Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen (Englisch, „Erweitert“ oder „Premium“ laden).",
  },

  sources: {
    title: "Quellen & Lizenzen",
    subtitle:
      "Woher die Lerninhalte kommen. Danke an alle, die sie frei teilen!",
    content: "Inhalt",
    license: "Lizenz",
  },

  grammar: {
    title: "Grammatik",
    subtitle:
      "Themen nach CEFR-Stufe, mit kurzen Erklärungen, Beispielen und typischen Fehlern.",
    search: "Thema suchen …",
    empty: "Keine passenden Grammatikthemen gefunden.",
    examples: "Beispiele",
    mistakes: "Typische Fehler",
    practice: "Üben",
    read: "Gelesen",
    markRead: "Als gelesen markieren",
    markUnread: "Als ungelesen markieren",
    autoUnverified: "Automatisch erstellt, noch nicht geprüft.",
    more: "Mehr dazu",
    showDeExplanation: "Deutsche Erklärung zeigen",
    hideDeExplanation: "Deutsche Erklärung ausblenden",
    noPractice: "Für dieses Thema gibt es noch keine verknüpften Übungen.",
    back: "Zurück zu Grammatik",
  },

  progress: {
    points: "Punkte",
    hearts: "Herzen",
  },

  quests: {
    title: "Ziele",
    subtitle: "Sammle Punkte, erreiche dein Tagesziel und halte deinen Streak.",
    viewAll: "Alle",
    earnXp: (value: string) => `${value} Punkte sammeln`,
    streak: "Tage in Folge",
    activity: "Deine letzten 14 Tage",
    chartLabel: "Balkendiagramm der täglichen XP der letzten 14 Tage",
    chartTooltip: (date: string, xp: string) => `${date}: ${xp} XP`,
    loading: "Aktivität wird geladen …",
    goalReached: "Tagesziel erreicht – stark gemacht!",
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
    listenSlow: "Langsamer sprechen",
    typeAnswer: "Antwort auf Englisch eingeben …",
    removeTile: "entfernen",
    listenQuestion: "Was hörst du?",
    explanation: "Erklärung",
    correctAnswer: "Richtige Lösung",
    translateToFa: "Übersetze ins Persische",
    translateToEn: "Übersetze ins Englische",
    accuracy: "Genauigkeit",
    time: "Zeit",
    streakLabel: (streak: string, combo: string) =>
      `Serie: ${streak} Tage · Aktuelle Combo: ${combo}`,
    comboBonus: (combo: string, bonus: string) =>
      `Combo ${combo}! Bonus +${bonus} XP`,
    parts: {
      vocabulary: "Neue Wörter",
      grammar: "Grammatik",
      gap: "Lückentext",
      translation: "Übersetzung",
      spelling: "Rechtschreibung",
    },
    hintTip:
      "Tipp: Tippe auf ein unterstrichenes Wort, um seine Bedeutung zu sehen.",
  },

  gloss: {
    synonyms: "Synonyme",
    noun: "Nomen",
    verb: "Verb",
    adjective: "Adjektiv",
    adverb: "Adverb",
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
