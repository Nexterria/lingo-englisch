import { de } from "./de";
import { fa } from "./fa";
import type { Messages } from "./types";

/**
 * UI language. Default: Persian (right-to-left). Set NEXT_PUBLIC_UI_LANG=de
 * in .env for a German interface.
 */
const UI_LANG = process.env.NEXT_PUBLIC_UI_LANG === "de" ? "de" : "fa";

const LANGS = {
  de: { messages: de as Messages, dir: "ltr", numberLocale: "de-DE" },
  fa: { messages: fa, dir: "rtl", numberLocale: "fa-IR" },
} as const;

const current = LANGS[UI_LANG];

export const t: Messages = current.messages;

export const locale = { lang: UI_LANG, dir: current.dir } as const;

/** Format a number for the UI language (Persian digits in fa). */
export const formatNumber = (value: number) =>
  value.toLocaleString(current.numberLocale);
