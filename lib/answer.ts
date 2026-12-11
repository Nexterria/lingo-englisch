import { normalizePersian } from "./validation";

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Compares answers without case, punctuation and Persian spelling
    variants (Arabic ي/ك, harakat, extra half-spaces, Persian digits). */
export const normalizeAnswer = (value: string) =>
  normalizePersian(value)
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/\u200C/g, " ")
    .replace(/[۰-۹٠-٩]/g, (d) =>
      String(Math.max(PERSIAN_DIGITS.indexOf(d), ARABIC_DIGITS.indexOf(d)))
    )
    .toLowerCase()
    .replace(/\p{P}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
