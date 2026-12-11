/**
 * Emoji mapping is intentionally disabled: the app should stay text-first and
 * avoid emoji output in generated content.
 */
export const emojiFor = (word: string): string | null => {
  void word;
  return null;
};
