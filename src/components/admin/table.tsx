import type { ReactNode, ThHTMLAttributes, TdHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Table({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-2xl border border-white/10 bg-ink-900/60",
        className,
      )}
    >
      <table className="w-full min-w-[640px] border-collapse text-left">
        {children}
      </table>
    </div>
  );
}

export function TH({ children, className }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wide text-mist-500",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function TD({
  children,
  className,
}: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-3 text-sm text-mist-300 align-middle", className)}>
      {children}
    </td>
  );
}

export function TR({ children }: { children: ReactNode }) {
  return <tr className="border-t border-white/5 hover:bg-white/[0.03]">{children}</tr>;
}
