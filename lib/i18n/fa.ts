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
    missions: "نقش‌آفرینی",
    games: "بازی‌ها",
    city: "شهر من",
    learn: "یادگیری",
    grammar: "گرامر",
    review: "مرور",
    vocab: "آزمون واژه",
    chat: "هوش مصنوعی",
    settings: "تنظیمات",
    quests: "مأموریت‌ها",
    shop: "فروشگاه",
    words: "واژه‌ها",
    sources: "منابع",
    admin: "مدیریت محتوا",
    menu: "منو",
    dragHint: "با یک ضربه منو باز می‌شود؛ با کشیدن، دکمه جابه‌جا می‌شود.",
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
    whichIsRight: "این را خودت یک بار نوشته‌ای. کدام جمله درست است؟",
    buildRight: (wrong: string) => `جملهٔ درست را بساز. اشتباهت این بود: ${wrong}`,
    writeRight: (wrong: string) => `این جمله را درست بنویس: ${wrong}`,
    title: "مرور",
    subtitle:
      "واژه‌ها و تمرین‌های سررسیدشده را مرور کن. پاسخ‌های نادرست دوباره می‌آیند.",
    empty: "همه را مرور کردی! فعلاً کارتی سررسید نشده است.",
    finished: "دور مرور تمام شد.",
  },

  vocab: {
    title: "آزمون واژه",
    subtitle:
      "فقط واژه، بدون گرامر و جمله. یک سطح انتخاب کن: هر دور ۱۰ واژه دارد.",
    levelWords: (n: string) => `${n} واژه`,
    mine: "واژه‌های من",
    hint: "واژه‌هایی که اشتباه جواب بدهی خودکار به مرور می‌روند. اینجا قلبی از دست نمی‌دهی.",
    meaningOf: (english: string) => `معنی «${english}» چیست؟`,
    wordFor: (persian: string) => `کدام واژه یعنی «${persian}»؟`,
    typeWord: (persian: string) => `به انگلیسی بنویس: «${persian}»`,
    match: "هر واژه را به معنی‌اش وصل کن.",
    finished: "این دور تمام شد!",
    empty: "برای این انتخاب هنوز واژهٔ کافی نیست.",
    back: "بازگشت به انتخاب",
  },

  chat: {
    title: "گفت‌وگو با هوش مصنوعی",
    newChat: "گفت‌وگوی تازه",
    confirmTitle: "گفت‌وگوی تازه شروع شود؟",
    confirmText: "همهٔ پیام‌های قبلی پاک می‌شوند.",
    confirmYes: "بله، پاک کن",
    confirmNo: "انصراف",
    modes: {
      talk: "گفت‌وگو",
      correct: "تصحیح",
      translate: "ترجمه",
      ask: "پرسش",
      tutor: "معلم من",
      writing: "مربی نوشتن",
      speaking: "مربی صحبت",
      grammar: "توضیح گرامر",
    },
    send: "ارسال",
    input: "پیام",
    readAloud: "بخوان",
    tapWord: "برای شنیدن تلفظ، روی یک کلمهٔ انگلیسی بزن.",
    thinking: "هوش مصنوعی در حال نوشتن است …",
    retry: "دوباره",
    you: "تو",
    empty:
      "به انگلیسی بنویس یا پایین یک حالت انتخاب کن: گفت‌وگو، تصحیح، ترجمه یا پرسش.",
    tooLong: (max: string) => `هر پیام حداکثر ${max} نویسه.`,
    busy: "هوش مصنوعی هنوز پاسخ قبلی را می‌نویسد.",
    limits: (time: string) =>
      `همهٔ سهمیه‌های رایگان تمام شده‌اند. از ساعت ${time} دوباره می‌شود.`,
    failed: "هیچ هوش مصنوعی‌ای پاسخ نداد.",
    interrupted: "پاسخ نیمه‌کاره ماند، مثلاً به‌خاطر راه‌اندازی دوباره.",
    none: "هیچ سرویس هوش مصنوعی تنظیم نشده است.",
    reasons: {
      limit: "سهمیه تمام شد",
      key: "کلید پذیرفته نشد",
      denied: "دسترسی رد شد",
      error: "اختلال",
    },
    status: {
      ready: "آماده",
      limit: (time: string) => `مکث تا ${time}`,
      key: "کلید پذیرفته نشد",
      denied: "دسترسی رد شد",
      error: (time: string) => `اختلال تا ${time}`,
    },
    setupTitle: "راه‌اندازی گفت‌وگو با هوش مصنوعی",
    setupIntro:
      "این بخش اختیاری است. بدون راه‌اندازی، برنامه کاملاً بدون هوش مصنوعی می‌ماند. از هر چند سرویس زیر که می‌توانی یک کلید رایگان بگیر. Kilo و OVHcloud بدون حساب کار می‌کنند، Vercel و AxForge یک بار کارت بانکی می‌خواهند:",
    setupSteps:
      "کلید را روی Pi در فایل ‎.env.docker بنویس، مثلاً REQUESTY_API_KEY=…، و برنامه را دوباره اجرا کن: docker compose --env-file .env.docker up -d",
    setupPrivacy:
      "مهم: متن گفت‌وگو به سرویس‌دهنده فرستاده می‌شود. دسترسی‌های رایگان گاهی اجازه دارند از متن‌ها برای آموزش مدل استفاده کنند. چیز خصوصی ننویس. هر کسی در شبکهٔ خانگی‌ات می‌تواند از این گفت‌وگو استفاده کند، پس برنامه را در روتر باز نکن.",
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
    keepWords: (value: string) => `${value} واژه را واقعاً یاد نگه دار`,
    winMissions: (value: string) => `نقش‌آفرینی‌های برده: ${value}`,
    beatBosses: (value: string) => `غول‌های شکست‌خورده: ${value}`,
    reached: (n: string) => `${n} مرحله انجام شد`,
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
    listenSentence: "گوش دادن به کل جمله",
    listenSlow: "آهسته‌تر پخش کن",
    typeAnswer: "پاسخ را به انگلیسی بنویس …",
    listenQuestion: "چه چیزی می‌شنوید؟",
    removeTile: "حذف",
    explanation: "توضیح",
    correctAnswer: "پاسخ درست",
    buildSentence: "جملهٔ انگلیسی را بسازید",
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

  daily: {
    title: "مأموریت امروز",
    subtitle: "حدود ۱۰ دقیقه: مرور، درس تازه، استفاده.",
    review: "مرور",
    reviewText: (done: string, target: string) => `${done} از ${target} کارت`,
    reviewNone: "امروز چیزی برای مرور نیست",
    lesson: "درس تازه",
    lessonNone: "همهٔ درس‌ها تمام شد",
    use: "استفاده",
    useText: "تمرین، یک موقعیت یا یک بازی",
    start: "شروع",
    next: "ادامه",
    done: "مأموریت امروز انجام شد!",
    doneText: "آفرین! فردا کارت‌های تازه منتظرت هستند.",
    more: "یک بازی دیگر",
  },

  missions: {
    title: "نقش‌آفرینی",
    subtitle:
      "تو وسط صحنه هستی. به سه هدفت به انگلیسی برس تا برنده شوی.",
    goals: "هدف‌های تو",
    phrases: "این‌ها کمکت می‌کند",
    won: "انجام شد",
    open: "نیمه‌کاره",
    wonTitle: "مأموریت انجام شد!",
    wonText: (xp: string) => `به همهٔ هدف‌ها رسیدی: +${xp} امتیاز`,
    again: "شروع دوباره",
    back: "همهٔ نقش‌ها",
    input: "به انگلیسی بنویس …",
    better: "بهتر است",
    saved: "فردا این را دوباره تمرین می‌کنی.",
    translate: "ترجمه",
    thinking: "در حال نوشتن …",
    failed:
      "الان هیچ هوش مصنوعی جواب نمی‌دهد. پیامت ذخیره شد، کمی بعد دوباره امتحان کن.",
    none: "این بخش به هوش مصنوعی نیاز دارد. اول آن را در بخش هوش مصنوعی راه بینداز.",
    privacy:
      "پیام‌هایت برای سرویس هوش مصنوعی فرستاده می‌شود. می‌توانی اسم ساختگی بگویی؛ چیز خصوصی ننویس.",
  },

  games: {
    title: "بازی‌ها",
    subtitle: "دورهای کوتاه با واژه‌هایی که یاد گرفته‌ای.",
    blitz: "شصت ثانیه",
    blitzText: "هر چند واژه که می‌توانی، پیش از تمام شدن وقت.",
    duel: "دوئل شنیداری",
    duelText: "واژه را بشنو و از کامپیوتر سریع‌تر باش.",
    boss: "غول آخر",
    bossText: "سخت‌ترین واژه‌هایت از یک موضوع. ۳ قلب داری.",
    best: (n: string) => `رکورد: ${n}`,
    beaten: "شکست خورد",
    needWords: (n: string) =>
      `برای این بازی دست‌کم ${n} واژهٔ یادگرفته لازم است. اول یک درس بخوان.`,
    bossNeed: (n: string) => `از ${n} واژهٔ یادگرفته در یک موضوع`,
    start: "شروع",
    again: "دوباره",
    back: "همهٔ بازی‌ها",
    you: "تو",
    computer: "کامپیوتر",
    time: "وقت",
    points: "درست",
    won: "بردی!",
    lost: "این بار نشد",
    bossLost: "غول قوی‌تر بود",
    timeUp: "وقت تمام شد!",
    result: (right: string, xp: string) => `${right} درست · +${xp} امتیاز`,
    practise: "این واژه‌ها دوباره می‌آیند:",
    check: "حمله",
    hear: "دوباره بشنو",
    typeWord: "به انگلیسی بنویس",
  },

  city: {
    title: "شهر من",
    subtitle: "هر واژه‌ای که یاد گرفته‌ای یک خانه است. اگر یادت بماند، بزرگ می‌شود.",
    empty: "اینجا هنوز دشت است. بعد از اولین درس ساختن شروع می‌شود.",
    kept: "واقعاً یاد مانده",
    growing: "در حال رشد",
    new: "در حال ساخت",
    dark: "چراغ خاموش: مرور کن",
    next: (n: string) => `هدف بعدی: ${n} واژهٔ یادمانده`,
    legend: "یادمانده یعنی: بعد از حدود یک هفته هم واژه را بلد بودی.",
    words: (n: string) => `${n} واژه`,
    tap: "روی یک خانه بزن تا واژه‌اش را ببینی.",
    review: (n: string) => `مرور ${n} واژه`,
    goals: "هدف‌ها",
  },

  errors: {
    generic: "مشکلی پیش آمد. لطفاً دوباره امتحان کن.",
  },
};
