import { RowSkeleton, Skeleton } from "@/components/ui/skeleton";

export default function FavoritesLoading() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8">
      <Skeleton className="h-9 w-48 rounded-lg" />
      <Skeleton className="mt-3 h-4 w-72 rounded" />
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
