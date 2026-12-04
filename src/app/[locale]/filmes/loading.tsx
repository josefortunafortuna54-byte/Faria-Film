import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function MoviesLoading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <Skeleton className="h-9 w-48 rounded-lg" />
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 w-full rounded-xl sm:max-w-md" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {Array.from({ length: 7 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-20 rounded-full" />
        ))}
      </div>
      <div className="mt-8">
        <RowSkeleton count={12} />
      </div>
    </div>
  );
}
