/** Ranks, achievements and the challenge of the week. All from real data. */

/** Points needed for a rank: 0, 100, 300, 600, 1000 … */
const pointsFor = (rank: number) => 50 * rank * (rank - 1);

export const rankOf = (points: number) => {
  let rank = 1;
  while (pointsFor(rank + 1) <= points) rank++;
  const from = pointsFor(rank);
  const to = pointsFor(rank + 1);
  return {
    rank,
    missing: to - points,
    percent: ((points - from) / (to - from)) * 100,
  };
};

export type RewardValues = {
  points: number;
  kept: number;
  lessons: number;
  streak: number;
  texts: number;
  situations: number;
  safeTopics: number;
  spoken: number;
  diary: number;
  finals: number;
};

type Achievement = {
  key: string;
  emoji: string;
  title: { de: string; fa: string };
  value: keyof RewardValues;
  goal: number;
};

export const ACHIEVEMENTS: Achievement[] = [
  { key: "first-lesson", emoji: "🌱", value: "lessons", goal: 1, title: { de: "Erste Lektion fertig", fa: "اولین درس تمام شد" } },
  { key: "lessons-50", emoji: "🌳", value: "lessons", goal: 50, title: { de: "50 Lektionen fertig", fa: "۵۰ درس تمام شد" } },
  { key: "streak-7", emoji: "🔥", value: "streak", goal: 7, title: { de: "7 Tage in Folge gelernt", fa: "۷ روز پشت سر هم" } },
  { key: "kept-25", emoji: "🏠", value: "kept", goal: 25, title: { de: "25 Wörter behalten", fa: "۲۵ واژه در یاد ماند" } },
  { key: "kept-250", emoji: "🏙️", value: "kept", goal: 250, title: { de: "250 Wörter behalten", fa: "۲۵۰ واژه در یاد ماند" } },
  { key: "texts-5", emoji: "📖", value: "texts", goal: 5, title: { de: "5 Texte gelesen", fa: "۵ متن خوانده شد" } },
  { key: "situations-3", emoji: "🎭", value: "situations", goal: 3, title: { de: "3 Situationen gemeistert", fa: "۳ موقعیت انجام شد" } },
  { key: "spoken-30", emoji: "🗣️", value: "spoken", goal: 30, title: { de: "30 Sätze gesprochen", fa: "۳۰ جمله گفته شد" } },
  { key: "topics-3", emoji: "🧩", value: "safeTopics", goal: 3, title: { de: "3 Grammatikthemen sicher", fa: "تسلط بر ۳ موضوع گرامر" } },
  { key: "diary-5", emoji: "📔", value: "diary", goal: 5, title: { de: "5 Tagebucheinträge", fa: "۵ یادداشت روزانه" } },
  { key: "final-1", emoji: "🏆", value: "finals", goal: 1, title: { de: "Ersten Abschlusstest bestanden", fa: "قبولی در اولین آزمون پایانی" } },
];

export const reached = (values: RewardValues) =>
  ACHIEVEMENTS.filter((a) => values[a.value] >= a.goal).map((a) => a.key);

const CHALLENGES = [
  { kinds: ["reading"], goal: 15, href: "/practice/reading", emoji: "📖", title: { de: "15 Fragen zu Lesetexten beantworten", fa: "پاسخ به ۱۵ پرسش از متن‌ها" } },
  { kinds: ["dictation", "dialog"], goal: 20, href: "/practice/listening", emoji: "🎧", title: { de: "20 Höraufgaben lösen", fa: "حل ۲۰ تمرین شنیداری" } },
  { kinds: ["gap", "error", "builder"], goal: 30, href: "/practice/grammar", emoji: "🧩", title: { de: "30 Grammatikaufgaben lösen", fa: "حل ۳۰ تمرین گرامر" } },
  { kinds: ["shadowing"], goal: 18, href: "/practice/speaking", emoji: "🗣️", title: { de: "18 Sätze nachsprechen", fa: "تکرار ۱۸ جمله" } },
];

/** Monday of the week of a day ("2026-12-30" → "2026-12-28"). */
export const weekStart = (dateKey: string) => {
  const day = new Date(`${dateKey}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
};

/** Another skill every week; the count starts on Monday. */
export const weeklyChallenge = (
  dateKey: string,
  answers: { kind: string; activityDate: string }[]
) => {
  const monday = weekStart(dateKey);
  const week = Math.floor(Date.parse(monday) / (7 * 86_400_000));
  const challenge = CHALLENGES[week % CHALLENGES.length];
  const count = answers.filter(
    (a) => a.activityDate >= monday && challenge.kinds.includes(a.kind)
  ).length;
  return { ...challenge, count: Math.min(count, challenge.goal) };
};
