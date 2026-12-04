import { Skeleton } from "@/components/ui/skeleton";

export default function ReadBookLoading() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col md:h-[calc(100vh-72px)]">
      <div className="border-b border-white/10 bg-ink-900/95">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 md:px-6">
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-4 flex-1 max-w-56 rounded" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
        <div className="h-0.5 w-full bg-white/10" aria-hidden="true" />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 py-6">
        <Skeleton className="h-full max-h-[75vh] w-full max-w-[min(90vw,620px)] rounded-xl" />
      </div>
    </div>
  );
}
