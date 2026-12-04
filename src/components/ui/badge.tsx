import { cn } from "@/lib/utils";

type Tone = "free" | "premium" | "neutral" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  free: "bg-success-500 text-white",
  premium: "bg-brand-500 text-white",
  neutral: "bg-ink-600 text-mist-300",
  success: "bg-success-500/15 text-success-400 border border-success-500/30",
  warning: "bg-gold-400/15 text-gold-400 border border-gold-400/30",
  danger: "bg-brand-500/15 text-brand-400 border border-brand-500/30",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
