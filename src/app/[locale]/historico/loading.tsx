import { Skeleton } from "@/components/ui/skeleton";

export default function HistoryLoading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Skeleton className="h-9 w-72 rounded-lg" />
          <Skeleton className="mt-3 h-4 w-80 rounded" />
        </div>
        <Skeleton className="h-9 w-40 rounded-full" />
      </div>
      <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-900/80 p-2.5"
            aria-hidden="true"
          >
            <Skeleton className="aspect-video w-32 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-4/5 rounded" />
              <Skeleton className="mt-2 h-3 w-1/2 rounded" />
              <Skeleton className="mt-3 h-1 w-full rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
