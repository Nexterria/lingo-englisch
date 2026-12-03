/**
 * Pronunciation via the browser's built-in Web Speech API (no server, no key).
 * Only English (Latin script) text is spoken.
 */
const LATIN = /[A-Za-z]/;

export const isEnglish = (text: string) => LATIN.test(text);

export const speakEnglish = (text: string, rate = 0.9) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  if (!isEnglish(text)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = rate;

  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.toLowerCase().startsWith("en"));
  if (voice) utterance.voice = voice;

  window.speechSynthesis.speak(utterance);
};

let current: HTMLAudioElement | null = null;

/** Plays a pronunciation file; calls onError (e.g. offline) if it fails. */
export const playAudio = (src: string, onError?: () => void) => {
  if (typeof window === "undefined") return;
  current?.pause();
  current = new Audio(src);
  current.play().catch(() => onError?.());
};
