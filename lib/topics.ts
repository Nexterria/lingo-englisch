/**
 * The 35 openjam categories with a German and Persian name.
 * `concrete` topics get picture-based noun exercises.
 */
export type Topic = {
  de: string;
  fa: string;
  concrete?: boolean;
};

export const TOPICS: Record<string, Topic> = {
  person: { de: "Menschen", fa: "آدم‌ها", concrete: true },
  family: { de: "Familie", fa: "خانواده" },
  relationship: { de: "Beziehungen", fa: "روابط" },
  emotion: { de: "Gefühle", fa: "احساسات" },
  body: { de: "Körper", fa: "بدن", concrete: true },
  health: { de: "Gesundheit", fa: "سلامتی" },
  food: { de: "Essen", fa: "غذا", concrete: true },
  drink: { de: "Getränke", fa: "نوشیدنی", concrete: true },
  clothing: { de: "Kleidung", fa: "لباس", concrete: true },
  home: { de: "Zuhause", fa: "خانه", concrete: true },
  tool: {
    de: "Werkzeuge & Dinge",
    fa: "ابزار و وسایل",
    concrete: true,
  },
  animal: { de: "Tiere", fa: "حیوانات", concrete: true },
  plant: { de: "Pflanzen", fa: "گیاهان", concrete: true },
  nature: {
    de: "Natur & Wetter",
    fa: "طبیعت و هوا",
    concrete: true,
  },
  place: { de: "Orte", fa: "مکان‌ها", concrete: true },
  city: { de: "Stadt", fa: "شهر", concrete: true },
  country: { de: "Länder", fa: "کشورها" },
  travel: { de: "Reisen", fa: "سفر", concrete: true },
  vehicle: { de: "Fahrzeuge", fa: "وسایل نقلیه", concrete: true },
  time: { de: "Zeit", fa: "زمان" },
  event: { de: "Ereignisse", fa: "رویدادها" },
  school: {
    de: "Schule & Lernen",
    fa: "مدرسه و یادگیری",
    concrete: true,
  },
  work: { de: "Arbeit", fa: "کار" },
  profession: { de: "Berufe", fa: "شغل‌ها", concrete: true },
  money: { de: "Geld & Einkaufen", fa: "پول و خرید" },
  sport: { de: "Sport", fa: "ورزش", concrete: true },
  arts: { de: "Kunst & Musik", fa: "هنر و موسیقی", concrete: true },
  media: { de: "Medien", fa: "رسانه", concrete: true },
  technology: { de: "Technik", fa: "فناوری", concrete: true },
  science: { de: "Wissenschaft", fa: "علم" },
  society: { de: "Gesellschaft", fa: "جامعه" },
  religion: { de: "Religion", fa: "دین" },
  action: { de: "Tätigkeiten (Verben)", fa: "کارها (فعل‌ها)" },
  quality: {
    de: "Eigenschaften (Adjektive)",
    fa: "ویژگی‌ها (صفت‌ها)",
  },
  abstract: { de: "Allgemeine Wörter", fa: "واژه‌های عمومی" },
};

/** Order in which topics appear inside a level (everyday topics first). */
export const TOPIC_ORDER = Object.keys(TOPICS);
