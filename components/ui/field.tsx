/** Classes for text fields, so all of them look and behave the same. */
export const fieldClass =
  "w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground placeholder:text-muted-foreground disabled:opacity-60";

/** Round choice (level, filter, tab); `active` is the chosen one. */
export const chipClass = (active: boolean) =>
  `inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-bold transition ${
    active
      ? "border-brand-500 bg-lingo-primarySoft text-brand-700"
      : "border-border bg-card text-foreground hover:bg-accent"
  }`;
