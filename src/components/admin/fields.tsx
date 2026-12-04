import type { ReactNode, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/input";

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && (
        <p className="mt-1.5 text-xs text-mist-500">{hint}</p>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-brand-400">
          {error}
        </p>
      )}
    </div>
  );
}

export const selectClass =
  "h-11 w-full rounded-xl border border-white/10 bg-ink-800 px-4 text-sm text-white transition-colors focus:border-brand-500 focus:outline-none disabled:opacity-50";

export function Select({
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(selectClass, className)} {...props} />;
}

export function Checkbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-ink-800 px-3 py-2.5 text-sm text-mist-300 transition-colors hover:border-white/25",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 shrink-0 accent-[var(--color-brand-500)]"
      />
      <span className="truncate">{label}</span>
    </label>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-ink-800 px-4 py-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 shrink-0 accent-[var(--color-brand-500)]"
      />
      <span className="text-sm font-medium text-mist-300">{label}</span>
    </label>
  );
}
