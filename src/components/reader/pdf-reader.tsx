"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { ErrorState } from "@/components/ui/state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDict } from "@/i18n/LocaleProvider";
import { saveReadingProgress } from "@/lib/actions/reading";
import { ReaderControlButton, ReaderToolbar } from "./reader-toolbar";
import type { ReaderProps } from "./reader";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.25;
const SAVE_DELAY_MS = 5000;

const pdfOptions = {
  cMapUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/cmaps/`,
  cMapPacked: true,
  standardFontDataUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/standard_fonts/`,
  wasmUrl: `https://unpkg.com/pdfjs-dist@${pdfjs.version}/wasm/`,
};

export default function PdfReader({
  bookId,
  fileUrl,
  title,
  exitHref,
  initialProgress,
  initialLocation,
}: ReaderProps) {
  const dict = useDict();

  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);

  const appliedInitialRef = useRef(false);
  const pendingRef = useRef<{
    progress: number;
    location: Record<string, unknown> | null;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushSave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    void saveReadingProgress({
      bookId,
      progress: pending.progress,
      location: pending.location,
    }).catch(() => {});
  }, [bookId]);

  const saveLater = useCallback(
    (progress: number, location: Record<string, unknown> | null) => {
      pendingRef.current = { progress, location };
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        const pending = pendingRef.current;
        if (!pending) return;
        pendingRef.current = null;
        void saveReadingProgress({
          bookId,
          progress: pending.progress,
          location: pending.location,
        }).catch(() => {});
      }, SAVE_DELAY_MS);
    },
    [bookId],
  );

  useEffect(() => flushSave, [flushSave]);

  const progress =
    numPages > 0 ? Math.round((pageNumber / numPages) * 1000) / 10 : 0;

  const goToPage = useCallback(
    (next: number) => {
      if (numPages === 0) return;
      const clamped = Math.min(Math.max(next, 1), numPages);
      if (clamped === pageNumber) return;
      setPageNumber(clamped);
      saveLater(Math.round((clamped / numPages) * 1000) / 10, {
        page: clamped,
        numPages,
      });
    },
    [numPages, pageNumber, saveLater],
  );

  function handleLoadSuccess(pdf: { numPages: number }) {
    const total = pdf.numPages;
    setNumPages(total);
    setFailed(false);

    if (!appliedInitialRef.current) {
      appliedInitialRef.current = true;
      const storedPage =
        typeof initialLocation?.page === "number" ? initialLocation.page : null;
      const fromProgress =
        initialProgress > 0 && total > 0
          ? Math.ceil((initialProgress / 100) * total)
          : 1;
      const target = storedPage ?? fromProgress;
      setPageNumber(Math.min(Math.max(target, 1), total));
    }
  }

  function handleLoadError() {
    setFailed(true);
  }

  function zoomIn() {
    setScale((current) => Math.min(MAX_SCALE, current + ZOOM_STEP));
  }

  function zoomOut() {
    setScale((current) => Math.max(MIN_SCALE, current - ZOOM_STEP));
  }

  const controls = (
    <>
      <ReaderControlButton
        onClick={() => goToPage(pageNumber - 1)}
        label={dict.books.prevPage}
        disabled={failed || pageNumber <= 1}
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </ReaderControlButton>

      <span
        aria-live="polite"
        className="hidden min-w-[6.5rem] text-center text-xs font-semibold text-mist-300 sm:block"
      >
        {dict.books.page} {pageNumber} {dict.common.of} {numPages || "—"}
      </span>

      <ReaderControlButton
        onClick={() => goToPage(pageNumber + 1)}
        label={dict.books.nextPage}
        disabled={failed || numPages === 0 || pageNumber >= numPages}
      >
        <ChevronRight size={16} aria-hidden="true" />
      </ReaderControlButton>

      <ReaderControlButton
        onClick={zoomOut}
        label={dict.books.zoomOut}
        disabled={failed || scale <= MIN_SCALE}
      >
        <Minus size={16} aria-hidden="true" />
      </ReaderControlButton>

      <ReaderControlButton
        onClick={zoomIn}
        label={dict.books.zoomIn}
        disabled={failed || scale >= MAX_SCALE}
      >
        <Plus size={16} aria-hidden="true" />
      </ReaderControlButton>
    </>
  );

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col md:h-[calc(100vh-72px)]">
      <ReaderToolbar
        exitHref={exitHref}
        title={title}
        progress={progress}
        controls={controls}
      />

      <div className="min-h-0 flex-1 overflow-auto bg-ink-950 px-3 py-4 md:px-6">
        {failed ? (
          <div className="mx-auto max-w-3xl px-2 py-10">
            <ErrorState
              title={dict.books.fileLoadError}
              description={dict.common.errorDescription}
              retryLabel={dict.common.retry}
              onRetry={() => {
                appliedInitialRef.current = false;
                setFailed(false);
              }}
            />
          </div>
        ) : (
          <div className="flex min-h-full justify-center">
            <Document
              file={fileUrl}
              options={pdfOptions}
              suspense={false}
              loading={
                <div className="flex w-full justify-center">
                  <Skeleton className="h-[70vh] w-full max-w-[min(90vw,620px)] rounded-xl" />
                </div>
              }
              error={
                <div className="mx-auto max-w-3xl px-2 py-10">
                  <ErrorState
                    title={dict.books.fileLoadError}
                    description={dict.common.errorDescription}
                    retryLabel={dict.common.retry}
                    onRetry={() => {
                      appliedInitialRef.current = false;
                      setFailed(false);
                    }}
                  />
                </div>
              }
              onLoadSuccess={handleLoadSuccess}
              onLoadError={handleLoadError}
              onSourceError={handleLoadError}
            >
              <Page
                pageNumber={pageNumber}
                scale={scale}
                renderAnnotationLayer
                renderTextLayer
                loading={
                  <Skeleton className="h-[70vh] w-full max-w-[min(90vw,620px)] rounded-xl" />
                }
              />
            </Document>
          </div>
        )}
      </div>
    </div>
  );
}
