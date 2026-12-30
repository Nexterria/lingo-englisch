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
    missions: "Missionen",
    games: "Spiele",
    city: "Meine Stadt",
    learn: "Lernen",
    grammar: "Grammatik",
    review: "Wiederholen",
    vocab: "Vokabel-Quiz",
    chat: "KI",
    settings: "Einstellungen",
    quests: "Ziele",
    shop: "Shop",
    words: "Wörter",
    sources: "Quellen",
    admin: "Inhalte verwalten",
    menu: "Menü",
    dragHint: "Antippen öffnet das Menü, Ziehen verschiebt den Knopf.",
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
    whichIsRight: "Das hast du selbst einmal geschrieben. Welcher Satz ist richtig?",
    buildRight: (wrong: string) => `Bau den richtigen Satz. Dein Fehler war: ${wrong}`,
    writeRight: (wrong: string) => `Schreib diesen Satz richtig: ${wrong}`,
    title: "Wiederholen",
    subtitle:
      "Übe fällige Wörter und Aufgaben. Falsche Antworten kommen wieder.",
    empty: "Alles wiederholt! Im Moment sind keine Karten fällig.",
    finished: "Wiederholungsrunde geschafft.",
  },

  vocab: {
    title: "Vokabel-Quiz",
    subtitle:
      "Nur Wörter, ohne Grammatik und Sätze. Wähle eine Stufe: Jede Runde hat 10 Wörter.",
    levelWords: (n: string) => `${n} Wörter`,
    mine: "Meine Wörter",
    hint: "Falsch beantwortete Wörter kommen automatisch in die Wiederholung. Hier verlierst du keine Herzen.",
    meaningOf: (english: string) => `Was bedeutet „${english}“?`,
    wordFor: (persian: string) => `Welches Wort bedeutet „${persian}“?`,
    typeWord: (persian: string) => `Schreibe auf Englisch: „${persian}“`,
    match: "Verbinde jedes Wort mit seiner Bedeutung.",
    finished: "Runde geschafft!",
    empty: "Für diese Auswahl gibt es noch nicht genug Wörter.",
    back: "Zurück zur Auswahl",
  },

  chat: {
    title: "KI-Chat",
    newChat: "Neues Gespräch",
    confirmTitle: "Neues Gespräch beginnen?",
    confirmText: "Der ganze bisherige Verlauf wird gelöscht.",
    confirmYes: "Ja, löschen",
    confirmNo: "Abbrechen",
    modes: {
      talk: "Gespräch",
      correct: "Korrigieren",
      translate: "Übersetzen",
      ask: "Fragen",
      tutor: "Mein Tutor",
      writing: "Schreib-Coach",
      speaking: "Sprech-Coach",
      grammar: "Grammatik erklären",
    },
    send: "Senden",
    input: "Nachricht",
    readAloud: "Vorlesen",
    tapWord: "Tippe auf ein englisches Wort, um es zu hören.",
    thinking: "Die KI schreibt …",
    retry: "Nochmal",
    you: "Du",
    empty:
      "Schreib auf Englisch drauflos oder wähle unten eine Art: Gespräch, Korrigieren, Übersetzen oder Fragen.",
    tooLong: (max: string) => `Höchstens ${max} Zeichen pro Nachricht.`,
    busy: "Die KI schreibt noch an der letzten Antwort.",
    limits: (time: string) =>
      `Alle freien Limits sind erreicht. Weiter geht es ab ${time}.`,
    failed: "Keine KI hat geantwortet.",
    interrupted:
      "Die Antwort wurde unterbrochen, zum Beispiel durch einen Neustart.",
    none: "Kein KI-Anbieter eingerichtet.",
    reasons: {
      limit: "Limit erreicht",
      key: "Schlüssel abgelehnt",
      denied: "Zugriff verweigert",
      error: "Störung",
    },
    status: {
      ready: "bereit",
      limit: (time: string) => `pausiert bis ${time}`,
      key: "Schlüssel abgelehnt",
      denied: "Zugriff verweigert",
      error: (time: string) => `gestört bis ${time}`,
    },
    setupTitle: "KI-Chat einrichten",
    setupIntro:
      "Der Chat ist freiwillig. Ohne Einrichtung bleibt die App ganz ohne KI. Hol dir bei möglichst vielen Anbietern einen kostenlosen Schlüssel. Kilo und OVHcloud gehen ohne Konto, Vercel und AxForge fragen einmal nach einer Karte:",
    setupSteps:
      "Trag den Schlüssel auf dem Pi in die Datei .env.docker ein, zum Beispiel REQUESTY_API_KEY=…, und starte die App neu: docker compose --env-file .env.docker up -d",
    setupPrivacy:
      "Wichtig: Dein Gespräch geht an den Anbieter. Kostenlose Zugänge dürfen Texte teils zum Training nutzen. Schreib nichts Privates hinein. Jeder in deinem Heimnetz kann den Chat benutzen, gib die App deshalb nicht im Router frei.",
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
    keepWords: (value: string) => `${value} Wörter wirklich behalten`,
    winMissions: (value: string) => `Missionen geschafft: ${value}`,
    beatBosses: (value: string) => `Endgegner besiegt: ${value}`,
    reached: (n: string) => `${n} Etappen geschafft`,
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
    listenSentence: "Ganzen Satz anhören",
    listenSlow: "Langsamer sprechen",
    typeAnswer: "Antwort auf Englisch eingeben …",
    removeTile: "entfernen",
    listenQuestion: "Was hörst du?",
    explanation: "Erklärung",
    correctAnswer: "Richtige Lösung",
    buildSentence: "Bilde den englischen Satz",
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

  daily: {
    title: "Tagesmission",
    subtitle: "Etwa 10 Minuten: wiederholen, Neues lernen, anwenden.",
    review: "Wiederholen",
    reviewText: (done: string, target: string) => `${done} von ${target} Karten`,
    reviewNone: "Heute ist nichts fällig",
    lesson: "Neue Lektion",
    lessonNone: "Alle Lektionen geschafft",
    use: "Anwenden",
    useText: "Üben, eine Situation oder ein Spiel",
    start: "Los geht’s",
    next: "Weiter",
    done: "Tagesmission geschafft!",
    doneText: "Stark! Morgen warten neue Karten auf dich.",
    more: "Noch ein Spiel",
  },

  missions: {
    title: "Missionen",
    subtitle:
      "Du bist mitten in der Szene. Erreiche deine drei Ziele auf Englisch, dann gewinnst du.",
    goals: "Deine Ziele",
    phrases: "Das hilft dir",
    won: "Geschafft",
    open: "Angefangen",
    wonTitle: "Mission geschafft!",
    wonText: (xp: string) => `Alle Ziele erreicht: +${xp} Punkte`,
    again: "Neu beginnen",
    back: "Alle Missionen",
    input: "Schreib auf Englisch …",
    better: "Besser",
    saved: "Das übst du morgen noch einmal.",
    translate: "Übersetzung",
    thinking: "schreibt …",
    failed:
      "Gerade antwortet keine KI. Deine Nachricht ist gespeichert, versuch es gleich noch einmal.",
    none: "Missionen brauchen die KI. Richte sie zuerst im KI-Chat ein.",
    privacy:
      "Deine Nachrichten gehen an den KI-Anbieter. Erfinde ruhig einen Namen und schreib nichts Privates.",
  },

  games: {
    title: "Spiele",
    subtitle: "Kurze Runden mit den Wörtern, die du schon gelernt hast.",
    blitz: "60-Sekunden-Blitz",
    blitzText: "So viele Wörter wie möglich, bevor die Zeit abläuft.",
    duel: "Hör-Duell",
    duelText: "Hör das Wort und sei schneller als der Computer.",
    boss: "Endgegner",
    bossText: "Deine schwierigsten Wörter aus einem Thema. Du hast 3 Herzen.",
    best: (n: string) => `Rekord: ${n}`,
    beaten: "Besiegt",
    needWords: (n: string) =>
      `Dafür brauchst du mindestens ${n} gelernte Wörter. Mach zuerst eine Lektion.`,
    bossNeed: (n: string) => `Ab ${n} gelernten Wörtern in einem Thema`,
    start: "Start",
    again: "Nochmal",
    back: "Alle Spiele",
    you: "Du",
    computer: "Computer",
    time: "Zeit",
    points: "Treffer",
    won: "Gewonnen!",
    lost: "Knapp verloren",
    bossLost: "Der Endgegner war stärker",
    timeUp: "Die Zeit ist um!",
    result: (right: string, xp: string) => `${right} richtig · +${xp} Punkte`,
    practise: "Diese Wörter kommen wieder dran:",
    check: "Angriff",
    hear: "Nochmal hören",
    typeWord: "Schreibe es auf Englisch",
  },

  city: {
    title: "Meine Stadt",
    subtitle: "Jedes gelernte Wort ist ein Haus. Es wächst, wenn du es behältst.",
    empty: "Hier ist noch Wiese. Nach deiner ersten Lektion wird gebaut.",
    kept: "Wirklich behalten",
    growing: "Wächst",
    new: "Baustelle",
    dark: "Licht aus: wiederholen",
    next: (n: string) => `Nächstes Ziel: ${n} behaltene Wörter`,
    legend:
      "Behalten heißt: Du wusstest das Wort auch nach etwa einer Woche noch.",
    words: (n: string) => `${n} Wörter`,
    tap: "Tippe auf ein Haus, um sein Wort zu sehen.",
    review: (n: string) => `${n} Wörter wiederholen`,
    goals: "Ziele",
  },

  errors: {
    generic: "Etwas ist schiefgelaufen. Bitte versuche es nochmal.",
  },
} as const;
