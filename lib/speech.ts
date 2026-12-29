/**
 * Pronunciation with one voice everywhere: the browser's built-in Web Speech
 * API (no server, no key, no AI service). The best natural-sounding female
 * English voice of the device is picked automatically; it can be changed
 * under /settings. Audio files are only used when the browser has no
 * English voice.
 */
import { speechChunks } from "./spoken-text";

const LATIN = /[A-Za-z]/;
const STORAGE_KEY = "lingo-voice";

export const isEnglish = (text: string) => LATIN.test(text);

const supported = () =>
  typeof window !== "undefined" && "speechSynthesis" in window;

// Names of common female voices (Windows/Edge, Chrome, macOS/iOS, Android).
const FEMALE =
  /\b(aria|jenny|ava|emma|michelle|ana|sonia|libby|maisie|natasha|clara|zira|hazel|susan|samantha|allison|karen|moira|tessa|serena|fiona|victoria|kate|nicky|joanna|salli|kendra|kimberly|ivy|female|woman)\b|google (us|uk) english(?! male)|en-us-x-(tpc|iob|iog|sfg)|en-gb-x-(gba|gbc)/i;
const MALE =
  /\b(guy|davis|tony|jason|eric|andrew|brian|christopher|roger|steffan|ryan|thomas|david|mark|george|james|daniel|alex|fred|rishi|aaron|arthur|oliver|tom|male|man)\b|en-us-x-(iom|tpd)|en-gb-x-(gbb|gbd|rjs)/i;
const NATURAL = /natural|neural|online|premium|enhanced|wavenet/i;

const score = (v: SpeechSynthesisVoice) => {
  let s = 0;
  if (FEMALE.test(v.name) || FEMALE.test(v.voiceURI)) s += 100;
  if (MALE.test(v.name) || MALE.test(v.voiceURI)) s -= 100;
  if (NATURAL.test(v.name)) s += 50;
  if (/^en[-_]us/i.test(v.lang)) s += 10;
  else if (/^en[-_]gb/i.test(v.lang)) s += 5;
  if (!v.localService) s += 3; // cloud voices sound more natural
  if (v.default) s += 1;
  return s;
};

/** All English voices, best (natural female) first. */
export const englishVoices = () =>
  supported()
    ? window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith("en"))
        .sort((a, b) => score(b) - score(a))
    : [];

export const getSavedVoice = () =>
  typeof window === "undefined" ? null : localStorage.getItem(STORAGE_KEY);

export const saveVoice = (voiceURI: string | null) => {
  if (voiceURI) localStorage.setItem(STORAGE_KEY, voiceURI);
  else localStorage.removeItem(STORAGE_KEY);
};

const pickVoice = () => {
  const voices = englishVoices();
  const saved = getSavedVoice();
  return voices.find((v) => v.voiceURI === saved) ?? voices[0] ?? null;
};

// Voices load asynchronously in Chrome: ask early so the list is ready.
if (supported()) window.speechSynthesis.getVoices();

let current: HTMLAudioElement | null = null;

/** Plays a pronunciation file; calls onError (e.g. offline) if it fails. */
export const playAudio = (src: string, onError?: () => void) => {
  if (typeof window === "undefined") return;
  current?.pause();
  current = new Audio(src);
  current.play().catch(() => onError?.());
};

/**
 * Speaks English text with the chosen voice. `audioSrc` is only a fallback
 * for browsers without an English voice, so the voice stays the same.
 */
export const speakEnglish = (
  text: string,
  rate = 0.9,
  audioSrc?: string | null,
  voiceURI?: string
) => {
  if (!isEnglish(text)) return;

  // Chrome loads its voices a moment after the page: wait once, then speak.
  if (supported() && window.speechSynthesis.getVoices().length === 0) {
    let done = false;
    const retry = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener("voiceschanged", retry);
      if (window.speechSynthesis.getVoices().length > 0)
        speakEnglish(text, rate, audioSrc, voiceURI);
      else if (audioSrc) playAudio(audioSrc);
    };
    window.speechSynthesis.addEventListener("voiceschanged", retry);
    setTimeout(retry, 1500);
    return;
  }

  const voice = voiceURI
    ? (englishVoices().find((v) => v.voiceURI === voiceURI) ?? null)
    : pickVoice();

  if (!supported() || !voice) {
    if (audioSrc) playAudio(audioSrc);
    return;
  }

  current?.pause();
  window.speechSynthesis.cancel();

  for (const chunk of speechChunks(text)) {
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  }
};

export const isSpeaking = () => supported() && window.speechSynthesis.speaking;

export const stopSpeaking = () => {
  current?.pause();
  if (supported()) window.speechSynthesis.cancel();
};

/** Pronounces a word or sentence with the app voice. */
export const pronounce = (text: string, audioSrc?: string | null, rate = 0.9) =>
  speakEnglish(text, rate, audioSrc);
