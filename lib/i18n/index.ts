import { de } from "./de";
import { fa } from "./fa";
import type { Messages } from "./types";

/**
 * UI language. Default: German. Set NEXT_PUBLIC_UI_LANG=fa in .env for a
 * Persian (right-to-left) interface.
 */
const UI_LANG = process.env.NEXT_PUBLIC_UI_LANG === "fa" ? "fa" : "de";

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
