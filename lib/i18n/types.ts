import type { de } from "./de";

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { [K in keyof T]: Widen<T[K]> };

/** Every UI language must provide the same keys as the German file. */
export type Messages = Widen<typeof de>;
