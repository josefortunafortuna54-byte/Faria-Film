import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function SearchLoading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <Skeleton className="h-9 w-44 rounded-lg" />
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Skeleton className="h-11 w-full rounded-xl sm:max-w-lg" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
      <div className="mt-8 flex flex-col gap-12">
        <div>
          <Skeleton className="h-6 w-32 rounded-lg" />
          <div className="mt-4">
            <RowSkeleton count={6} />
          </div>
        </div>
        <div>
          <Skeleton className="h-6 w-32 rounded-lg" />
          <div className="mt-4">
            <RowSkeleton count={6} />
          </div>
        </div>
      </div>
    </div>
  );
}
