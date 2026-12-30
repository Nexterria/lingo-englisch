import type { ReactNode } from "react";

/** One number with its name; the number comes from saved results only. */
export const StatTile = ({
  value,
  label,
  note,
  icon,
}: {
  value: ReactNode;
  label: ReactNode;
  note?: ReactNode;
  icon?: ReactNode;
}) => (
  <div className="h-full rounded-2xl border border-border bg-card p-4 shadow-card">
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      {icon && <span aria-hidden>{icon}</span>}
      {label}
    </p>
    <p className="mt-1 text-2xl font-extrabold leading-tight">{value}</p>
    {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
  </div>
);
