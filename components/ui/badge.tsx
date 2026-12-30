import { cn } from "@/lib/utils";

const TONES = {
  neutral: "bg-muted text-muted-foreground",
  brand: "bg-lingo-primarySoft text-brand-700",
  success: "bg-lingo-successSoft text-lingo-successForeground",
  danger: "bg-lingo-dangerSoft text-lingo-dangerForeground",
  gold: "bg-lingo-goldSoft text-lingo-goldForeground",
  info: "bg-lingo-infoSoft text-lingo-infoForeground",
} as const;

export type Tone = keyof typeof TONES;

export const Badge = ({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) => (
  <span
    className={cn(
      "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold leading-5",
      TONES[tone],
      className
    )}
    {...props}
  />
);
