import type { ReactNode } from "react";

/** Nothing here yet: say why and offer the next step. */
export const EmptyState = ({
  emoji,
  text,
  action,
}: {
  emoji: string;
  text: ReactNode;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input px-6 py-10 text-center">
    <span aria-hidden className="text-4xl">
      {emoji}
    </span>
    <p className="max-w-prose text-muted-foreground">{text}</p>
    {action}
  </div>
);
