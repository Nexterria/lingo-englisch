/**
 * The 35 openjam categories with a German name, a Persian name and an icon.
 * `concrete` topics get pictures (emoji) for their words.
 */
export type Topic = {
  de: string;
  fa: string;
  icon: string;
  concrete?: boolean;
};

export const TOPICS: Record<string, Topic> = {
  person: { de: "Menschen", fa: "آدم‌ها", icon: "🧑", concrete: true },
  family: { de: "Familie", fa: "خانواده", icon: "👨‍👩‍👧" },
  relationship: { de: "Beziehungen", fa: "روابط", icon: "🤝" },
  emotion: { de: "Gefühle", fa: "احساسات", icon: "😊" },
  body: { de: "Körper", fa: "بدن", icon: "🫀", concrete: true },
  health: { de: "Gesundheit", fa: "سلامتی", icon: "🩺" },
  food: { de: "Essen", fa: "غذا", icon: "🍎", concrete: true },
  drink: { de: "Getränke", fa: "نوشیدنی", icon: "🥤", concrete: true },
  clothing: { de: "Kleidung", fa: "لباس", icon: "👕", concrete: true },
  home: { de: "Zuhause", fa: "خانه", icon: "🏠", concrete: true },
  tool: {
    de: "Werkzeuge & Dinge",
    fa: "ابزار و وسایل",
    icon: "🔧",
    concrete: true,
  },
  animal: { de: "Tiere", fa: "حیوانات", icon: "🐶", concrete: true },
  plant: { de: "Pflanzen", fa: "گیاهان", icon: "🌳", concrete: true },
  nature: {
    de: "Natur & Wetter",
    fa: "طبیعت و هوا",
    icon: "🌤️",
    concrete: true,
  },
  place: { de: "Orte", fa: "مکان‌ها", icon: "📍", concrete: true },
  city: { de: "Stadt", fa: "شهر", icon: "🏙️", concrete: true },
  country: { de: "Länder", fa: "کشورها", icon: "🌍" },
  travel: { de: "Reisen", fa: "سفر", icon: "✈️", concrete: true },
  vehicle: { de: "Fahrzeuge", fa: "وسایل نقلیه", icon: "🚗", concrete: true },
  time: { de: "Zeit", fa: "زمان", icon: "⏰" },
  event: { de: "Ereignisse", fa: "رویدادها", icon: "🎉" },
  school: {
    de: "Schule & Lernen",
    fa: "مدرسه و یادگیری",
    icon: "🎒",
    concrete: true,
  },
  work: { de: "Arbeit", fa: "کار", icon: "💼" },
  profession: { de: "Berufe", fa: "شغل‌ها", icon: "👩‍⚕️", concrete: true },
  money: { de: "Geld & Einkaufen", fa: "پول و خرید", icon: "💶" },
  sport: { de: "Sport", fa: "ورزش", icon: "⚽", concrete: true },
  arts: { de: "Kunst & Musik", fa: "هنر و موسیقی", icon: "🎨", concrete: true },
  media: { de: "Medien", fa: "رسانه", icon: "📺", concrete: true },
  technology: { de: "Technik", fa: "فناوری", icon: "💻", concrete: true },
  science: { de: "Wissenschaft", fa: "علم", icon: "🔬" },
  society: { de: "Gesellschaft", fa: "جامعه", icon: "🏛️" },
  religion: { de: "Religion", fa: "دین", icon: "🕊️" },
  action: { de: "Tätigkeiten (Verben)", fa: "کارها (فعل‌ها)", icon: "🏃" },
  quality: {
    de: "Eigenschaften (Adjektive)",
    fa: "ویژگی‌ها (صفت‌ها)",
    icon: "✨",
  },
  abstract: { de: "Allgemeine Wörter", fa: "واژه‌های عمومی", icon: "💡" },
};

/** Order in which topics appear inside a level (everyday topics first). */
export const TOPIC_ORDER = Object.keys(TOPICS);
