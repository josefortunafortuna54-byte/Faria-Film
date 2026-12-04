"use client";

import dynamic from "next/dynamic";
import { BookOpen } from "lucide-react";
import { EmptyState } from "@/components/ui/state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDict } from "@/i18n/LocaleProvider";

export type ReaderProps = {
  bookId: string;
  fileUrl: string;
  format: "pdf" | "epub";
  title: string;
  exitHref: string;
  initialProgress: number;
  initialLocation: Record<string, unknown> | null;
};

function ReaderLoading() {
  const dict = useDict();
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4">
      <Skeleton className="h-10 w-56 rounded-xl" />
      <Skeleton className="h-4 w-40 rounded-lg" />
      <p className="text-sm text-mist-400">{dict.books.loadingReader}</p>
    </div>
  );
}

const PdfReader = dynamic(() => import("./pdf-reader"), {
  ssr: false,
  loading: ReaderLoading,
});

const EpubReader = dynamic(() => import("./epub-reader"), {
  ssr: false,
  loading: ReaderLoading,
});

export function Reader(props: ReaderProps) {
  const dict = useDict();

  if (props.format === "pdf") return <PdfReader {...props} />;
  if (props.format === "epub") return <EpubReader {...props} />;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <EmptyState
        title={dict.books.unsupportedFormat}
        description={dict.common.errorDescription}
        icon={<BookOpen size={26} aria-hidden="true" />}
      />
    </div>
  );
}
