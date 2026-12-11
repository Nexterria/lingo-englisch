/** Review status of content, from least to most trusted. */
export const VALIDATION_STATUSES = [
  "needs_review",
  "unverified",
  "verified",
] as const;
export type ValidationStatus = (typeof VALIDATION_STATUSES)[number];

export const isValidationStatus = (v: string): v is ValidationStatus =>
  (VALIDATION_STATUSES as readonly string[]).includes(v);

/**
 * Which content appears in lessons, set with LESSON_MIN_STATUS:
 *   all (default)  everything, also content that failed a check
 *   unverified     everything except "needs_review"
 *   verified       only content a person has checked
 */
export const lessonStatuses = (
  setting = process.env.LESSON_MIN_STATUS ?? "all"
): ValidationStatus[] | null => {
  if (setting === "verified") return ["verified"];
  if (setting === "unverified") return ["unverified", "verified"];
  return null; // all
};

/** Arabic letters that look like Persian ones, and other spelling fixes. */
export const normalizePersian = (text: string) =>
  text
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ً-ْ](?=‌)/g, "") // harakat before ZWNJ
    .replace(/‌{2,}/g, "‌")
    .replace(/‌(?=\s)|(?<=\s)‌/g, "") // ZWNJ next to a space
    .replace(/[ \t]{2,}/g, " ")
    .trim();
