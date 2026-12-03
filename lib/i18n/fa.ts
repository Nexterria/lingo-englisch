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
    quests: "مأموریت‌ها",
    shop: "فروشگاه",
    admin: "مدیریت محتوا",
    menu: "منو",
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
  },

  progress: {
    points: "امتیاز",
    hearts: "قلب‌ها",
  },

  quests: {
    title: "مأموریت‌ها",
    subtitle: "با جمع کردن امتیاز، مأموریت‌ها را کامل کن.",
    viewAll: "همه",
    earnXp: (value: string) => `${value} امتیاز بگیر`,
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
    explanation: "توضیح",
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
