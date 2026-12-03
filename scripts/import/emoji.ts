/**
 * Finds an emoji picture for an English noun, using the emoji names from
 * emojibase-data (MIT). Emoji are drawn by the device's own emoji font, so
 * no image files or image licenses are needed.
 */
import { createRequire } from "node:module";

type Emoji = { label: string; emoji: string; tags?: string[] };

const require = createRequire(import.meta.url);
const data = require("emojibase-data/en/data.json") as Emoji[];

/** Hand-picked matches where the emoji name differs from the word. */
const MANUAL: Record<string, string> = {
  car: "🚗",
  dog: "🐶",
  cat: "🐱",
  man: "👨",
  woman: "👩",
  boy: "👦",
  girl: "👧",
  child: "🧒",
  baby: "👶",
  teacher: "🧑‍🏫",
  student: "🧑‍🎓",
  doctor: "🧑‍⚕️",
  water: "💧",
  milk: "🥛",
  tea: "🍵",
  coffee: "☕",
  phone: "📱",
  computer: "💻",
  sun: "☀️",
  rain: "🌧️",
  snow: "❄️",
  tree: "🌳",
  flower: "🌸",
  money: "💶",
  school: "🏫",
  hospital: "🏥",
  bus: "🚌",
  train: "🚆",
  plane: "✈️",
  airplane: "✈️",
  bicycle: "🚲",
  bike: "🚲",
  shirt: "👕",
  shoe: "👟",
  eye: "👁️",
  hand: "✋",
  heart: "❤️",
  apple: "🍎",
  banana: "🍌",
  orange: "🍊",
  egg: "🥚",
  cheese: "🧀",
  rice: "🍚",
  ball: "⚽",
  box: "📦",
  bag: "👜",
  chair: "🪑",
  window: "🪟",
  clock: "🕒",
  pen: "🖊️",
  pencil: "✏️",
  horse: "🐴",
  cow: "🐮",
  bird: "🐦",
  mountain: "⛰️",
  river: "🏞️",
  sea: "🌊",
  moon: "🌙",
  shop: "🏪",
  restaurant: "🍽️",
  family: "👨‍👩‍👧",
  friend: "🧑‍🤝‍🧑",
  police: "👮",
  nurse: "🧑‍⚕️",
  cook: "🧑‍🍳",
  farmer: "🧑‍🌾",
  ticket: "🎫",
  gift: "🎁",
  music: "🎵",
  game: "🎮",
};

/** Exact emoji names that do not fit the everyday word. */
const SKIP = new Set([
  "green",
  "food",
  "room",
  "head",
  "hair",
  "mark",
  "board",
  "sign",
  "bar",
  "machine",
  "engine",
  "worker",
  "office",
]);

const byLabel = new Map<string, string>();
for (const e of data) {
  const label = e.label.toLowerCase();
  if (!byLabel.has(label)) byLabel.set(label, e.emoji);
}

export const emojiFor = (word: string): string | null => {
  const key = word.toLowerCase();
  if (MANUAL[key]) return MANUAL[key];
  if (SKIP.has(key)) return null;
  return byLabel.get(key) ?? null;
};
