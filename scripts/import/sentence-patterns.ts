/**
 * Short everyday sentences built from hand-written patterns, English and
 * Persian. Every pattern belongs to a group of words it makes sense for:
 * "I need a …" for things, "My … hurts" for body parts.
 *
 * The groups are word lists and not just the topics of lib/topics.ts,
 * because openjam's topics are too rough for sentences ("tiger" and
 * "burger" are listed under people, "tower" under home). A word that is in
 * no group gets no sentence: fewer exercises are better than nonsense.
 *
 * "word:فارسی" sets the Persian word for the sentence where the dictionary
 * meaning would sound wrong in it. Otherwise the meaning of the word is used.
 */
import { indefiniteArticle, shortMeaning } from "./grammar";

export type PatternWord = { english: string; meaningFa: string };
export type PatternSentence = { en: string; fa: string };

type Pattern = (en: string, fa: string, a: string) => [string, string];

/** "my …" as an ending: دست → دستم, پا → پایم, شانه → شانه‌ام. */
export const withMy = (fa: string) => {
  if (/[او]$/.test(fa)) return `${fa}یم`;
  if (/[هی]$/.test(fa)) return `${fa}‌ام`;
  return `${fa}م`;
};

/** "your …": the same ending with ت (دستت, پایت, شانه‌ات). */
export const withYour = (fa: string) => withMy(fa).replace(/م$/, "ت");

const needThing: Pattern = (en, fa, a) => [
  `I need ${a} ${en}.`,
  `به یک ${fa} نیاز دارم.`,
];
const buyThing: Pattern = (en, fa, a) => [
  `I want to buy ${a} ${en}.`,
  `می‌خواهم یک ${fa} بخرم.`,
];
const haveThing: Pattern = (en, fa, a) => [
  `Do you have ${a} ${en}?`,
  `${fa} داری؟`,
];
const whereIs: Pattern = (en, fa) => [`Where is the ${en}?`, `${fa} کجاست؟`];
const likeThis: Pattern = (en, fa) => [
  `I like this ${en}.`,
  `این ${fa} را دوست دارم.`,
];
const veryGood: Pattern = (en, fa) => [
  `The ${en} is very good.`,
  `${fa} خیلی خوب است.`,
];

const GROUPS: { name: string; words: string; patterns: Pattern[] }[] = [
  {
    name: "thing",
    words: `key pen pencil umbrella map ticket knife spoon fork bowl basket
      bucket ladder hammer battery notebook dictionary suitcase pillow tent
      camera:دوربین bicycle taxi envelope stamp candle needle comb brush
      lighter printer car:ماشین toothbrush passport textbook folder bottle
      mug lock rope box towel blanket chair table desk lamp mirror sofa
      carpet refrigerator saucepan phone:تلفن computer:کامپیوتر book:کتاب`,
    patterns: [needThing, whereIs, haveThing, buyThing],
  },
  {
    name: "clothes",
    words: `hat shirt jacket:کاپشن coat belt scarf skirt sweater dress:لباس
      handbag wallet backpack tie wristwatch bag:کیف`,
    patterns: [needThing, likeThis, buyThing, whereIs],
  },
  {
    name: "place",
    words: `bank hotel station hospital library museum school restaurant
      airport church theater university bakery cafe mosque stadium shop
      drugstore mall market park:پارک supermarket:سوپرمارکت
      pharmacy:داروخانه`,
    patterns: [
      whereIs,
      (en, fa, a) => [
        `Is there ${a} ${en} near here?`,
        `این نزدیکی ${fa} هست؟`,
      ],
      (en, fa) => [
        `How can I go to the ${en}?`,
        `چطور می‌توانم به ${fa} بروم؟`,
      ],
    ],
  },
  {
    name: "room",
    words: `bathroom toilet kitchen bedroom elevator balcony classroom
      basement laboratory office:دفتر garage`,
    patterns: [
      whereIs,
      (en, fa) => [`She is in the ${en}.`, `او در ${fa} است.`],
    ],
  },
  {
    name: "body part",
    words: `head hand eye arm leg neck nose shoulder ear knee tooth foot
      finger stomach chest ankle wrist elbow lip hip toe thumb heel tongue
      throat`,
    patterns: [
      (en, fa) => [`My ${en} hurts.`, `${withMy(fa)} درد می‌کند.`],
      (en, fa) => [`Does your ${en} hurt?`, `${withYour(fa)} درد می‌کند؟`],
    ],
  },
  {
    name: "face",
    words: "face",
    patterns: [(en) => [`Wash your ${en}.`, "صورتت را بشور."]],
  },
  {
    name: "food, countable",
    words: `apple orange banana sandwich pizza salad cookie biscuit
      hamburger:همبرگر cake:کیک`,
    patterns: [
      (en, fa, a) => [
        `I would like ${a} ${en}, please.`,
        `لطفاً یک ${fa} می‌خواهم.`,
      ],
      veryGood,
    ],
  },
  {
    name: "food and drink, uncountable",
    words: `water coffee tea milk juice rice bread cheese soup chicken fish
      meat fruit chocolate butter sugar salt jam honey sauce lemonade soda
      ice spaghetti dessert`,
    patterns: [
      (en, fa) => [
        `I would like some ${en}, please.`,
        `لطفاً کمی ${fa} می‌خواهم.`,
      ],
      veryGood,
      (en, fa) => [`Do you like ${en}?`, `${fa} دوست داری؟`],
    ],
  },
  {
    name: "meal",
    words: "breakfast lunch dinner",
    patterns: [
      (en, fa) => [`What is for ${en}?`, `${fa} چه داریم؟`],
      (en, fa) => [`The ${en} is ready.`, `${fa} آماده است.`],
    ],
  },
  {
    name: "job",
    words: `teacher nurse driver writer actor singer student worker officer
      secretary manager lawyer soldier scientist musician reporter engineer
      chef artist pilot guard poet surgeon researcher journalist:روزنامه‌نگار
      librarian photographer dentist farmer mechanic waiter accountant
      translator architect carpenter programmer psychologist
      doctor:دکتر professor`,
    patterns: [
      (en, fa, a) => [`My brother is ${a} ${en}.`, `برادرم ${fa} است.`],
      (en, fa, a) => [`My sister is ${a} ${en}.`, `خواهرم ${fa} است.`],
      (en, fa) => [`The ${en} is very nice.`, `${fa} خیلی مهربان است.`],
    ],
  },
  {
    name: "family and friends",
    words: `father mother son:پسر daughter:دختر brother sister:خواهر husband
      wife uncle aunt cousin grandmother grandfather friend neighbor
      boss:رئیس colleague`,
    patterns: [
      (en, fa) => [`This is my ${en}.`, `این ${withMy(fa)} است.`],
      (en, fa) => [`Where is your ${en}?`, `${withYour(fa)} کجاست؟`],
    ],
  },
  {
    name: "pet",
    words: "dog cat bird rabbit horse parrot kitten:بچه‌گربه",
    patterns: [
      (en, fa, a) => [`I have ${a} ${en}.`, `من یک ${fa} دارم.`],
      (en, fa) => [`Where is the ${en}?`, `${fa} کجاست؟`],
    ],
  },
  {
    name: "animal",
    words: `bear lion monkey elephant butterfly duck camel snake tiger sheep
      spider dolphin frog cow:گاو mouse`,
    patterns: [
      (en, fa) => [`Look at the ${en}!`, `به ${fa} نگاه کن!`],
      (en, fa, a) => [`I can see ${a} ${en}.`, `یک ${fa} می‌بینم.`],
    ],
  },
  {
    name: "transport",
    words: "bus train subway",
    patterns: [
      (en, fa) => [`I go to work by ${en}.`, `با ${fa} به سر کار می‌روم.`],
      whereIs,
    ],
  },
  // Adjectives: only with a subject they really fit
  {
    name: "weather",
    words: "cold warm cool sunny cloudy rainy hot:گرم",
    patterns: [
      (en, fa) => [`It is ${en} today.`, `امروز هوا ${fa} است.`],
      (en, fa) => [`It is not ${en} today.`, `امروز هوا ${fa} نیست.`],
    ],
  },
  {
    name: "feeling",
    words: `hungry thirsty happy:خوشحال sad angry sick busy ready nervous:مضطرب
      lonely proud:مفتخر married`,
    patterns: [
      (en, fa) => [`I am very ${en}.`, `من خیلی ${fa} هستم.`],
      (en, fa) => [`Are you ${en}?`, `${fa} هستی؟`],
    ],
  },
  {
    name: "room, adjective",
    words: "small big clean comfortable",
    patterns: [(en, fa) => [`The room is very ${en}.`, `اتاق خیلی ${fa} است.`]],
  },
  {
    name: "hands",
    words: "dirty wet",
    patterns: [(en, fa) => [`My hands are ${en}.`, `دست‌هایم ${fa} است.`]],
  },
  {
    name: "film or book",
    words: "interesting boring",
    patterns: [
      (en, fa) => [`This book is very ${en}.`, `این کتاب خیلی ${fa} است.`],
    ],
  },
  {
    name: "task",
    words: "easy difficult hard important useful",
    patterns: [
      (en, fa) => [`This lesson is very ${en}.`, `این درس خیلی ${fa} است.`],
    ],
  },
  {
    name: "price",
    words: "expensive:گران cheap",
    patterns: [
      (en, fa) => [`This shirt is very ${en}.`, `این پیراهن خیلی ${fa} است.`],
    ],
  },
  {
    name: "bag",
    words: "heavy empty",
    patterns: [(en, fa) => [`My bag is ${en}.`, `کیفم ${fa} است.`]],
  },
  {
    name: "door",
    words: "open",
    patterns: [(en, fa) => [`The door is ${en}.`, `در ${fa} است.`]],
  },
  {
    name: "food, adjective",
    words: "spicy tasty delicious:خوشمزه salty",
    patterns: [(en, fa) => [`The food is very ${en}.`, `غذا خیلی ${fa} است.`]],
  },
  {
    name: "street",
    words: "dangerous noisy",
    patterns: [
      (en, fa) => [`This street is very ${en}.`, `این خیابان خیلی ${fa} است.`],
    ],
  },
];

// not a matter of "very"
const NOT_GRADED = new Set(["married", "ready"]);

type Entry = { fa?: string; patterns: Pattern[] };
const byWord = new Map<string, Entry>();
for (const { words, patterns } of GROUPS)
  for (const item of words.trim().split(/\s+/)) {
    const [word, fa] = item.split(":");
    const entry = byWord.get(word);
    if (entry) entry.patterns.push(...patterns);
    else byWord.set(word, { fa, patterns: [...patterns] });
  }

/** Stable "random" number for a text: the same input gives the same pick
    on every import, so progress stays matched to its exercises. */
export const hashOf = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/**
 * All sentences of the patterns that fit the word, best mixed over the
 * course (another word starts with another pattern). Empty if none fits.
 */
export const patternSentences = (w: PatternWord): PatternSentence[] => {
  const entry = byWord.get(w.english);
  if (!entry) return [];
  const fa = entry.fa ?? shortMeaning(w.meaningFa);
  const start = hashOf(w.english) % entry.patterns.length;
  return [
    ...entry.patterns.slice(start),
    ...entry.patterns.slice(0, start),
  ].map((pattern) => {
    const [en, faText] = pattern(w.english, fa, indefiniteArticle(w.english));
    return NOT_GRADED.has(w.english)
      ? { en: en.replace("very ", ""), fa: faText.replace("خیلی ", "") }
      : { en, fa: faText };
  });
};
