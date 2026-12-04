import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function BookDetailLoading() {
  return (
    <div className="pb-14">
      <section className="border-b border-white/5 bg-gradient-to-b from-ink-800/70 via-ink-900 to-ink-950">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-8 px-4 py-10 md:flex-row md:px-8 md:py-14">
          <Skeleton className="aspect-[2/3] w-40 shrink-0 rounded-2xl md:w-56" />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-11 w-full max-w-xl rounded-lg" />
            <Skeleton className="mt-4 h-5 w-40 rounded-lg" />
            <div className="mt-5 flex gap-4">
              <Skeleton className="h-4 w-24 rounded" />
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-4 w-28 rounded" />
            </div>
            <Skeleton className="mt-7 h-12 w-44 rounded-full" />
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-8 md:px-8">
        <div>
          <Skeleton className="h-6 w-32 rounded-lg" />
          <Skeleton className="mt-4 h-4 w-full max-w-3xl rounded" />
          <Skeleton className="mt-2 h-4 w-5/6 max-w-3xl rounded" />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        </div>

        <div>
          <Skeleton className="h-6 w-44 rounded-lg" />
          <div className="mt-4">
            <RowSkeleton count={6} />
          </div>
        </div>
      </div>
    </div>
  );
}
