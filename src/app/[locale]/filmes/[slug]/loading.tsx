import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function MovieDetailLoading() {
  return (
    <div className="pb-14">
      <div className="relative min-h-[44vh] w-full overflow-hidden md:min-h-[52vh]">
        <div className="skeleton absolute inset-0" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        <div className="absolute inset-0">
          <div className="mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-8 pt-20 md:px-8 md:pb-10">
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="mt-4 h-12 w-full max-w-xl rounded-lg" />
            <Skeleton className="mt-4 h-11 w-44 rounded-full" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1600px] flex-col gap-12 px-4 pt-8 md:px-8">
        <Skeleton className="aspect-video w-full max-w-5xl rounded-2xl" />

        <div className="flex flex-col gap-6 md:flex-row md:gap-8">
          <Skeleton className="aspect-[2/3] w-40 shrink-0 rounded-xl" />
          <div className="flex-1">
            <Skeleton className="h-6 w-44 rounded-lg" />
            <Skeleton className="mt-4 h-4 w-full max-w-3xl rounded" />
            <Skeleton className="mt-2 h-4 w-5/6 max-w-3xl rounded" />
            <Skeleton className="mt-2 h-4 w-2/3 max-w-3xl rounded" />
            <div className="mt-5 flex gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </div>
        </div>

        <div>
          <Skeleton className="h-6 w-52 rounded-lg" />
          <div className="mt-4">
            <RowSkeleton count={6} />
          </div>
        </div>
      </div>
    </div>
  );
}
