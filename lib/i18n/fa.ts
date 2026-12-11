import type { Messages } from "./types";

/**
 * All UI texts in one place (Persian). English learning content lives in the
 * database, not here. To add another UI language later, create a file with
 * the same keys (e.g. de.ts) and switch the export in lib/i18n/index.ts.
 */
export const fa: Messages = {
  appName: "لینگو",
  appDescription: "یادگیری زبان انگلیسی با درس‌های کوتاه و تمرین روزانه",

  landing: {
    title: "انگلیسی را قدم‌به‌قدم، با درس‌های کوتاه و تمرین روزانه یاد بگیر.",
    start: "شروع یادگیری",
  },

  nav: {
    learn: "یادگیری",
    grammar: "گرامر",
    review: "مرور",
    settings: "تنظیمات",
    quests: "مأموریت‌ها",
    shop: "فروشگاه",
    words: "واژه‌ها",
    sources: "منابع",
    admin: "مدیریت محتوا",
    menu: "منو",
    theme: "ظاهر",
    themeLight: "حالت روشن",
    themeDark: "حالت تاریک",
  },

  courses: {
    title: "دوره‌ها",
    empty:
      "هنوز دوره‌ای وجود ندارد. محتوا را در content/lessons.csv اضافه کن و «pnpm db:seed» را اجرا کن.",
  },

  learn: {
    back: "بازگشت به دوره‌ها",
    continue: "ادامه",
    start: "شروع",
    level: "سطح",
    lessonsDone: (done: string, total: string) => `${done} از ${total} درس`,
    emptyLevel: "برای این سطح هنوز درسی وجود ندارد.",
    tips: "نکته‌ها",
    previousTip: "قبلی",
    nextTip: "بعدی",
    tipCounter: (current: string, total: string) => `${current} از ${total}`,
  },

  words: {
    lookup: "جست‌وجو در واژه‌نامه",
    title: "واژه‌نامه",
    subtitle: "واژه‌های انگلیسی با تلفظ و معنی فارسی.",
    search: "جستجوی واژه (انگلیسی یا فارسی) …",
    allLevels: "همه سطح‌ها",
    allTopics: "همه موضوع‌ها",
    empty:
      "واژه‌ای پیدا نشد. «pnpm content:import» و «pnpm db:seed» را اجرا کن.",
    play: "شنیدن تلفظ",
    more: "بیشتر",
    count: (n: string) => `${n} واژه`,
    addToReview: "افزودن به مرور",
    addedToReview: "به مرور اضافه شد",
  },

  review: {
    title: "مرور",
    subtitle:
      "واژه‌ها و تمرین‌های سررسیدشده را مرور کن. پاسخ‌های نادرست دوباره می‌آیند.",
    chooseWord: "کدام واژهٔ انگلیسی این معنی را دارد؟",
    empty: "همه را مرور کردی! فعلاً کارتی سررسید نشده است.",
    finished: "دور مرور تمام شد.",
  },

  settings: {
    title: "تنظیمات",
    dailyGoal: "هدف روزانه",
    skipListening: "رد کردن تمرین شنیداری",
    skipListeningDescription:
      "وقتی این گزینه روشن است، تمرین به شکل انتخاب واژه و بدون صدا نمایش داده می‌شود.",
    voice: "صدا",
    voiceDescription:
      "این صدا در همه جای برنامه استفاده می‌شود. به طور خودکار طبیعی‌ترین صدای زن انگلیسی دستگاه شما انتخاب می‌شود.",
    voiceAuto: "خودکار (پیشنهادی)",
    voiceTest: "گوش دادن",
    voiceNone: "مرورگر شما صدای انگلیسی ندارد. فایل‌های صوتی پخش می‌شوند.",
    voiceTip:
      "نکته: صداهای طبیعی‌تر در مرورگر Edge («Natural») یا در آیفون در Settings → Accessibility → Spoken Content → Voices (انگلیسی، نسخه Enhanced یا Premium) وجود دارند.",
  },

  sources: {
    title: "منابع و مجوزها",
    subtitle:
      "محتوای آموزشی از کجا می‌آید. سپاس از همه کسانی که آن را آزادانه به اشتراک می‌گذارند!",
    content: "محتوا",
    license: "مجوز",
  },

  grammar: {
    title: "گرامر",
    subtitle:
      "موضوع‌ها بر اساس سطح CEFR، همراه با توضیح کوتاه، مثال و خطاهای رایج.",
    search: "جست‌وجوی موضوع …",
    empty: "موضوع گرامری مطابقی پیدا نشد.",
    examples: "مثال‌ها",
    mistakes: "خطاهای رایج",
    practice: "تمرین",
    read: "خوانده شد",
    markRead: "علامت‌گذاری به‌عنوان خوانده‌شده",
    markUnread: "علامت‌گذاری به‌عنوان خوانده‌نشده",
    autoUnverified: "این محتوا خودکار ساخته شده و هنوز بررسی نشده است.",
    more: "مطالعه بیشتر",
    showDeExplanation: "نمایش توضیح آلمانی",
    hideDeExplanation: "پنهان‌کردن توضیح آلمانی",
    noPractice: "هنوز تمرین مرتبطی برای این موضوع وجود ندارد.",
    back: "بازگشت به گرامر",
  },

  progress: {
    points: "امتیاز",
    hearts: "قلب‌ها",
  },

  quests: {
    title: "مأموریت‌ها",
    subtitle: "امتیاز جمع کن، به هدف روزانه برس و زنجیرهٔ روزها را ادامه بده.",
    viewAll: "همه",
    earnXp: (value: string) => `${value} امتیاز بگیر`,
    streak: "روز پیاپی",
    activity: "۱۴ روز گذشته",
    chartLabel: "نمودار میله‌ای امتیاز روزانه در ۱۴ روز گذشته",
    chartTooltip: (date: string, xp: string) => `${date}: ${xp} امتیاز`,
    loading: "در حال بارگیری فعالیت …",
    goalReached: "به هدف روزانه رسیدی، آفرین!",
  },

  shop: {
    title: "فروشگاه",
    subtitle: "امتیازهایت را خرج کن.",
    refillHearts: "پر کردن قلب‌ها",
    full: "پر است",
  },

  lesson: {
    selectMeaning: "معنی درست را انتخاب کن",
    check: "بررسی",
    next: "بعدی",
    retry: "دوباره",
    continue: "ادامه",
    practiceAgain: "تمرین دوباره",
    correct: "آفرین، درست است!",
    wrong: "دوباره امتحان کن.",
    finished: "عالی بود! درس را تمام کردی.",
    totalXp: "امتیاز کل",
    heartsLeft: "قلب‌های باقی‌مانده",
    listen: "گوش دادن",
    listenSlow: "آهسته‌تر پخش کن",
    typeAnswer: "پاسخ را به انگلیسی بنویس …",
    listenQuestion: "چه چیزی می‌شنوید؟",
    removeTile: "حذف",
    explanation: "توضیح",
    correctAnswer: "پاسخ درست",
    translateToFa: "به فارسی ترجمه کنید",
    translateToEn: "به انگلیسی ترجمه کنید",
    accuracy: "دقت",
    time: "زمان",
    streakLabel: (streak: string, combo: string) =>
      `زنجیره: ${streak} روز · کمبو فعلی: ${combo}`,
    comboBonus: (combo: string, bonus: string) =>
      `کمبوی ${combo}! جایزه +${bonus} XP`,
    parts: {
      vocabulary: "واژه‌های تازه",
      grammar: "دستور زبان",
      gap: "جای خالی",
      translation: "ترجمه",
      spelling: "املا",
    },
    hintTip: "نکته: روی واژه‌های زیرخط‌دار بزنید تا معنی آن‌ها را ببینید.",
  },

  gloss: {
    synonyms: "مترادف‌ها",
    noun: "اسم",
    verb: "فعل",
    adjective: "صفت",
    adverb: "قید",
  },

  modals: {
    exitTitle: "صبر کن، نرو!",
    exitText: "داری از درس خارج می‌شوی. مطمئنی؟",
    keepLearning: "ادامه یادگیری",
    endSession: "پایان درس",
    heartsTitle: "قلب‌هایت تمام شد!",
    heartsText:
      "با تمرین درس‌های قبلی قلب جمع کن، یا در فروشگاه با امتیاز قلب بخر.",
    toShop: "رفتن به فروشگاه",
    noThanks: "نه، ممنون",
    practiceTitle: "درس تمرینی",
    practiceText:
      "با تمرین درس‌ها قلب و امتیاز به دست می‌آوری. در درس تمرینی قلب یا امتیاز از دست نمی‌دهی.",
    understood: "متوجه شدم",
  },

  errors: {
    generic: "مشکلی پیش آمد. لطفاً دوباره امتحان کن.",
  },
};
