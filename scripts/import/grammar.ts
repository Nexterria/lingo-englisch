/**
 * Grammar exercises made from the words of a lesson: plural, a/an,
 * he/she/it form, simple past, past participle, comparative, superlative.
 *
 * A form is only used when it is certain: irregular forms come from the
 * tables below, regular forms are built by rule and must also appear in
 * openjam's list of word forms. Explanations are in Persian.
 */
import type { ExerciseRow } from "./rows";

export type GrammarWord = {
  english: string;
  partOfSpeech: string;
  meaningFa: string;
  level: string;
  forms: string[];
};

export type GrammarItem = Pick<
  ExerciseRow,
  "type" | "question" | "answer" | "wrong" | "explanation_fa"
> & { kind: string; word: string };

/* ---------- tables ---------- */

// base past participle. Verbs with two correct forms (learnt/learned,
// shone/shined …) are left out, so a correct answer is never marked wrong.
const IRREGULAR_VERBS = `
arise arose arisen; awake awoke awoken; be was been; 
beat beat beaten; become became become; begin began begun; bend bent bent;
bet bet bet; bind bound bound; bite bit bitten; bleed bled bled;
blow blew blown; break broke broken; breed bred bred; bring brought brought;
build built built;  burst burst burst; buy bought bought;
catch caught caught; choose chose chosen; come came come; cost cost cost;
creep crept crept; cut cut cut; deal dealt dealt; dig dug dug; do did done;
draw drew drawn;  drink drank drunk; drive drove driven;
eat ate eaten; fall fell fallen; feed fed fed; feel felt felt;
fight fought fought; find found found; flee fled fled; fly flew flown;
forbid forbade forbidden; forget forgot forgotten; forgive forgave forgiven;
freeze froze frozen; get got got; give gave given; go went gone;
grind ground ground; grow grew grown; hang hung hung; have had had;
hear heard heard; hide hid hidden; hit hit hit; hold held held;
hurt hurt hurt; keep kept kept;  know knew known;
lay laid laid; lead led led;  
leave left left; lend lent lent; let let let;  
lose lost lost; make made made; mean meant meant; meet met met;
pay paid paid;  put put put; quit quit quit;
read read read; ride rode ridden; ring rang rung; rise rose risen;
run ran run; say said said; see saw seen; seek sought sought;
sell sold sold; send sent sent; set set set; shake shook shaken;
 shoot shot shot;  shrink shrank shrunk;
shut shut shut; sing sang sung; sink sank sunk; sit sat sat;
sleep slept slept; slide slid slid; speak spoke spoken; 
 spend spent spent;  spin spun spun;
split split split; spread spread spread; spring sprang sprung;
stand stood stood; steal stole stolen; stick stuck stuck; sting stung stung;
stink stank stunk; strike struck struck; swear swore sworn;
sweep swept swept; swim swam swum; swing swung swung; take took taken;
teach taught taught; tear tore torn; tell told told; think thought thought;
throw threw thrown; understand understood understood; upset upset upset;
wake woke woken; wear wore worn; weep wept wept; win won won;
wind wound wound; withdraw withdrew withdrawn; write wrote written;
overcome overcame overcome; undergo underwent undergone;
undertake undertook undertaken; forecast forecast forecast;
broadcast broadcast broadcast; outgrow outgrew outgrown;
`;

const VERBS = new Map<string, { past: string; participle: string }>();
for (const entry of IRREGULAR_VERBS.split(";")) {
  const [base, past, participle] = entry.trim().split(/\s+/);
  if (base && past && participle) VERBS.set(base, { past, participle });
}

/** Past forms and participles that differ from the base ("went", "gone"). */
export const irregularForms = () => {
  const pasts = new Set<string>();
  const participles = new Set<string>();
  for (const [base, { past, participle }] of VERBS) {
    if (past !== base) pasts.add(past);
    if (participle !== base) participles.add(participle);
  }
  return { pasts, participles };
};

const IRREGULAR_PLURALS: Record<string, string> = {
  man: "men",
  woman: "women",
  child: "children",
  person: "people",
  foot: "feet",
  tooth: "teeth",
  mouse: "mice",
  goose: "geese",
  life: "lives",
  wife: "wives",
  knife: "knives",
  leaf: "leaves",
  half: "halves",
  wolf: "wolves",
  shelf: "shelves",
  thief: "thieves",
  loaf: "loaves",
  potato: "potatoes",
  tomato: "tomatoes",
  hero: "heroes",
};
const PLURAL_WORDS = new Set([
  ...Object.values(IRREGULAR_PLURALS),
  "police",
  "cattle",
  "clothes",
  "news",
  "glasses",
  "trousers",
  "jeans",
  "scissors",
  "data",
  "media",
]);

// Usually uncountable: no plural, no "a/an" exercise
const UNCOUNTABLE = new Set(
  `advice air bread butter cash cheese coffee equipment evidence fun
  furniture gold hair health help homework information knowledge luck
  luggage meat milk money music news oil paper peace progress rain research
  rice salt sand snow software space sugar tea traffic transport water
  weather wood wool work`.split(/\s+/)
);
const UNCOUNTABLE_ENDING = /(istry|ology|ics|ness|ism|ware|dom|hood)$/;

const IRREGULAR_ADJECTIVES: Record<string, [string, string]> = {
  good: ["better", "best"],
  bad: ["worse", "worst"],
  far: ["further", "furthest"],
};

// modal and helper verbs, and words that are already a past form: no
// he/she/it or past exercise
const NO_VERB_FORMS = new Set([
  "are",
  "saw",
  "fell",
  "felt",
  "can",
  "could",
  "will",
  "would",
  "may",
  "might",
  "must",
  "shall",
  "should",
  "ought",
]);

/* ---------- helpers ---------- */

const VOWEL = /[aeiou]/;
const isConsonant = (ch: string | undefined) =>
  !!ch && /[a-z]/.test(ch) && !VOWEL.test(ch);

const syllables = (word: string) => {
  const groups = word.replace(/e$/, "").match(/[aeiouy]+/g);
  return Math.max(1, groups?.length ?? 1);
};

const unique = (items: string[], answer: string) =>
  [...new Set(items)]
    .filter((item) => item && item.toLowerCase() !== answer.toLowerCase())
    .slice(0, 3);

const simpleWord = (word: string) => /^[a-z]+$/.test(word);

/** First short Persian meaning: "خواستن، تمایل داشتن" → "خواستن". */
export const shortMeaning = (meaning: string) =>
  meaning.split(/[،,;؛(/]/)[0].trim();

/* ---------- nouns ---------- */

const plural = (w: GrammarWord) => {
  const n = w.english;
  if (PLURAL_WORDS.has(n) || UNCOUNTABLE.has(n) || UNCOUNTABLE_ENDING.test(n))
    return null;
  if (IRREGULAR_PLURALS[n])
    return { form: IRREGULAR_PLURALS[n], rule: "irregular" as const };
  let form: string;
  let rule: "s" | "es" | "ies";
  if (/(s|x|z|ch|sh)$/.test(n)) {
    form = `${n}es`;
    rule = "es";
  } else if (n.endsWith("y") && isConsonant(n.at(-2))) {
    form = `${n.slice(0, -1)}ies`;
    rule = "ies";
  } else {
    form = `${n}s`;
    rule = "s";
  }
  return w.forms.includes(form) ? { form, rule } : null;
};

const PLURAL_RULE_FA = {
  s: "بیشتر اسم‌ها با افزودن s جمع بسته می‌شوند",
  es: "اسم‌هایی که به s، x، z، ch یا sh ختم می‌شوند es می‌گیرند",
  ies: "اگر اسم به حرف بی‌صدا + y ختم شود، y به ies تبدیل می‌شود",
  irregular: "این اسم جمع بی‌قاعده دارد و باید حفظ شود",
};

const pluralItem = (w: GrammarWord): Item | null => {
  const p = plural(w);
  if (!p) return null;
  const n = w.english;
  const wrong = unique(
    [
      `${n}s`,
      `${n}es`,
      n.endsWith("y") ? `${n.slice(0, -1)}ies` : `${n}e`,
      n.endsWith("f") ? `${n.slice(0, -1)}ves` : "",
      n,
    ],
    p.form
  );
  return {
    kind: "plural",
    type: "SELECT",
    question: `Wie lautet der Plural von „${n}“ (${shortMeaning(w.meaningFa)})?`,
    answer: p.form,
    wrong,
    explanation_fa: `جمع (Plural): ${PLURAL_RULE_FA[p.rule]}: ${n} → ${p.form}.`,
  };
};

// "an" depends on the sound, not the letter
const AN_EXCEPTIONS = /^(hour|honest|honou?r|heir)/;
const A_EXCEPTIONS =
  /^(uni|use|usu|eu|one|once|ur[aeiou]|u[bcdfgklmnprstvz][aeiou])/;

/** "a" or "an" before a word (by sound: an hour, a university). */
export const indefiniteArticle = (word: string) =>
  AN_EXCEPTIONS.test(word) || (VOWEL.test(word[0]) && !A_EXCEPTIONS.test(word))
    ? "an"
    : "a";

const articleItem = (w: GrammarWord): Item | null => {
  const n = w.english;
  if (!plural(w) || PLURAL_WORDS.has(n)) return null; // only countable nouns
  const an =
    AN_EXCEPTIONS.test(n) || (VOWEL.test(n[0]) && !A_EXCEPTIONS.test(n));
  const answer = an ? "an" : "a";
  return {
    kind: "article",
    type: "SELECT",
    question: `Fülle die Lücke: It is ___ ${n}.`,
    answer,
    wrong: [an ? "a" : "an"],
    explanation_fa: `a قبل از کلمه‌ای می‌آید که با صدای بی‌صدا شروع شود و an قبل از صدای صدادار (a, e, i, o, u). مهم صداست نه حرف: an hour، a university. پاسخ: ${answer} ${n}.`,
  };
};

/* ---------- verbs ---------- */

const thirdPerson = (w: GrammarWord) => {
  const v = w.english;
  if (v === "be") return "is";
  if (v === "have") return "has";
  let form: string;
  if (/(s|x|z|ch|sh|o)$/.test(v)) form = `${v}es`;
  else if (v.endsWith("y") && isConsonant(v.at(-2)))
    form = `${v.slice(0, -1)}ies`;
  else form = `${v}s`;
  return w.forms.includes(form) ? form : null;
};

const regularPast = (w: GrammarWord) => {
  const v = w.english;
  const candidates: [string, string][] = [];
  if (v.endsWith("e")) candidates.push([`${v}d`, "e"]);
  else if (v.endsWith("y") && isConsonant(v.at(-2)))
    candidates.push([`${v.slice(0, -1)}ied`, "y"]);
  else {
    if (
      syllables(v) === 1 &&
      isConsonant(v.at(-1)) &&
      !/[wxy]$/.test(v) &&
      VOWEL.test(v.at(-2) ?? "") &&
      isConsonant(v.at(-3))
    )
      candidates.push([`${v}${v.at(-1)}ed`, "double"]);
    candidates.push([`${v}ed`, "ed"]);
  }
  const hit = candidates.find(([form]) => w.forms.includes(form));
  return hit ? { form: hit[0], rule: hit[1] } : null;
};

const PAST_RULE_FA: Record<string, string> = {
  ed: "فعل‌های باقاعده در گذشتهٔ ساده ed می‌گیرند",
  e: "اگر فعل به e ختم شود فقط d اضافه می‌شود",
  y: "اگر فعل به حرف بی‌صدا + y ختم شود، y به ied تبدیل می‌شود",
  double:
    "در فعل‌های کوتاه با الگوی بی‌صدا-صدادار-بی‌صدا، حرف آخر دو بار نوشته می‌شود",
};

const verbItems = (w: GrammarWord): Item[] => {
  const v = w.english;
  if (NO_VERB_FORMS.has(v)) return [];
  const items: Item[] = [];
  const third = thirdPerson(w);
  const irregular = VERBS.get(v);
  const regular = irregular ? null : regularPast(w);
  const past = irregular?.past ?? regular?.form;
  const naivePast = v.endsWith("e") ? `${v}d` : `${v}ed`;

  if (third && v !== "be") {
    const thirdRule =
      v === "have"
        ? "have برای he/she/it به has تبدیل می‌شود"
        : third.endsWith("ies")
          ? "اگر فعل به حرف بی‌صدا + y ختم شود، y به ies تبدیل می‌شود"
          : third.endsWith("es")
            ? "فعل‌هایی که به s، x، z، ch، sh یا o ختم می‌شوند es می‌گیرند"
            : "برای he/she/it به فعل s اضافه می‌شود";
    items.push({
      kind: "third",
      type: "SELECT",
      question: `Simple Present: Welche Form passt zu he/she/it? („${v}“, ${shortMeaning(w.meaningFa)})`,
      answer: third,
      wrong: unique([v, `${v}s`, `${v}es`, past ?? `${v}ing`], third),
      explanation_fa: `حال ساده (Simple Present): ${thirdRule}: she ${third}.`,
    });
  }

  if (past && v !== "be") {
    items.push({
      kind: "past",
      type: "SELECT",
      question: `Wie lautet das Simple Past von „${v}“ (${shortMeaning(w.meaningFa)})?`,
      answer: past,
      wrong: unique(
        [
          naivePast,
          irregular?.participle ?? "",
          third ?? `${v}s`,
          v,
          `${v}ing`,
        ],
        past
      ),
      explanation_fa: irregular
        ? `«${v}» فعل بی‌قاعده است: ${v} – ${irregular.past} – ${irregular.participle}. گذشتهٔ ساده (Simple Past): ${irregular.past}.`
        : `گذشتهٔ ساده (Simple Past): ${PAST_RULE_FA[regular!.rule]}: ${v} → ${past}.`,
    });
  }

  if (
    irregular &&
    irregular.participle !== irregular.past &&
    w.level !== "A1"
  ) {
    items.push({
      kind: "participle",
      type: "SELECT",
      question: `Past Participle (3. Form) von „${v}“? I have ___.`,
      answer: irregular.participle,
      wrong: unique([irregular.past, naivePast, v], irregular.participle),
      explanation_fa: `اسم مفعول (Past Participle) برای زمان‌های کامل مثل Present Perfect به کار می‌رود: I have ${irregular.participle}. سه شکل فعل: ${v} – ${irregular.past} – ${irregular.participle}.`,
    });
  }
  return items;
};

/* ---------- adjectives ---------- */

// Long adjectives that can be compared ("more careful"). Endings like -al
// or -ic are left out: "national", "medical" are usually not compared.
const LONG_SUFFIX = /(ful|ous|ive|able|ible|ent|ant|ing)$/;

/** Comparative and superlative, or null if not sure. */
export const comparison = (w: GrammarWord) => {
  const a = w.english;
  if (IRREGULAR_ADJECTIVES[a]) {
    const [comp, sup] = IRREGULAR_ADJECTIVES[a];
    return { comp, sup, rule: "irregular" as const };
  }
  const short =
    syllables(a) === 1 || (syllables(a) === 2 && /[^aeiou]y$/.test(a));
  if (short) {
    let stem = a;
    if (a.endsWith("y") && isConsonant(a.at(-2))) stem = `${a.slice(0, -1)}i`;
    else if (a.endsWith("e")) stem = a.slice(0, -1);
    else if (
      isConsonant(a.at(-1)) &&
      !/[wxy]$/.test(a) &&
      VOWEL.test(a.at(-2) ?? "") &&
      !VOWEL.test(a.at(-3) ?? "x")
    )
      stem = `${a}${a.at(-1)}`;
    const comp = `${stem}er`;
    const sup = `${stem}est`;
    if (w.forms.includes(comp) && w.forms.includes(sup))
      return {
        comp,
        sup,
        rule: stem.endsWith("i") ? ("y" as const) : ("er" as const),
      };
    return null;
  }
  if (syllables(a) >= 2 && LONG_SUFFIX.test(a))
    return { comp: `more ${a}`, sup: `most ${a}`, rule: "more" as const };
  return null;
};

const COMPARE_RULE_FA = {
  er: "صفت‌های کوتاه (یک‌هجایی) er و est می‌گیرند",
  y: "صفت‌هایی که به y ختم می‌شوند ier و iest می‌گیرند",
  more: "صفت‌های بلند با more و most مقایسه می‌شوند",
  irregular: "این صفت بی‌قاعده است و باید حفظ شود",
};

// typical learner mistakes as wrong answers: "famouser", "famousest"
const er = (a: string) => (a.endsWith("e") ? `${a}r` : `${a}er`);
const est = (a: string) => (a.endsWith("e") ? `${a}st` : `${a}est`);

const adjectiveItems = (w: GrammarWord): Item[] => {
  const c = comparison(w);
  if (!c) return [];
  const a = w.english;
  const rule = `${COMPARE_RULE_FA[c.rule]}: ${a} – ${c.comp} – ${c.sup}.`;
  const items: Item[] = [
    {
      kind: "comparative",
      type: "SELECT",
      question: `Fülle die Lücke: This one is ___ than that one. („${a}“, ${shortMeaning(w.meaningFa)})`,
      answer: c.comp,
      wrong: unique(
        c.rule === "more"
          ? [er(a), c.sup, `more ${er(a)}`]
          : [`more ${a}`, c.sup, `${a}er`, `${a}r`],
        c.comp
      ),
      explanation_fa: `صفت تفضیلی (Komparativ) + than: ${rule}`,
    },
  ];
  if (w.level !== "A1")
    items.push({
      kind: "superlative",
      type: "SELECT",
      question: `Fülle die Lücke: It is the ___ of all. („${a}“, ${shortMeaning(w.meaningFa)})`,
      answer: c.sup,
      wrong: unique(
        c.rule === "more"
          ? [est(a), c.comp, `most ${est(a)}`]
          : [`most ${a}`, c.comp, `${a}est`, `${a}st`],
        c.sup
      ),
      explanation_fa: `صفت عالی (Superlativ) با the: ${rule}`,
    });
  return items;
};

/** All grammar exercises that can be made from one word. */
export const grammarItems = (w: GrammarWord): GrammarItem[] =>
  itemsOf(w).map((item) => ({ ...item, word: w.english }));

type Item = Omit<GrammarItem, "word">;

const itemsOf = (w: GrammarWord): Item[] => {
  if (!simpleWord(w.english)) return [];
  if (w.partOfSpeech === "noun")
    return [pluralItem(w), articleItem(w)].filter(
      (item): item is Item => !!item
    );
  if (w.partOfSpeech === "verb") return verbItems(w);
  if (w.partOfSpeech === "adjective") return adjectiveItems(w);
  return [];
};

/** A countable noun (it has a sure plural), so "the X is" is correct. */
export const isCountable = (w: GrammarWord) =>
  simpleWord(w.english) && !PLURAL_WORDS.has(w.english) && !!plural(w);

export const isPluralWord = (word: string) => PLURAL_WORDS.has(word);
