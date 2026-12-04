"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Book, Location as EpubLocation, Rendition } from "epubjs";
import { ErrorState } from "@/components/ui/state";
import { Skeleton } from "@/components/ui/skeleton";
import { useDict } from "@/i18n/LocaleProvider";
import { saveReadingProgress } from "@/lib/actions/reading";
import { ReaderControlButton, ReaderToolbar } from "./reader-toolbar";
import type { ReaderProps } from "./reader";

const SAVE_DELAY_MS = 5000;
const LOCATION_CHARS = 600;

export default function EpubReader({
  bookId,
  fileUrl,
  title,
  exitHref,
  initialProgress,
  initialLocation,
}: ReaderProps) {
  const dict = useDict();

  const holderRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const renditionRef = useRef<Rendition | null>(null);
  const initialLocationRef = useRef(initialLocation);
  const pendingRef = useRef<{
    progress: number;
    location: Record<string, unknown> | null;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [progress, setProgress] = useState(initialProgress);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [attempt, setAttempt] = useState(0);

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
    (nextProgress: number, location: Record<string, unknown> | null) => {
      pendingRef.current = { progress: nextProgress, location };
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

  useEffect(() => {
    let cancelled = false;
    const holder = holderRef.current;
    if (!holder) return;

    (async () => {
      try {
        const response = await fetch(fileUrl);
        if (!response.ok) throw new Error("fetch_failed");
        const data = await response.arrayBuffer();
        if (cancelled) return;

        const { default: ePub } = await import("epubjs");
        if (cancelled) return;

        const book = ePub(data);
        bookRef.current = book;
        await book.ready;

        try {
          await book.locations.generate(LOCATION_CHARS);
        } catch {
          // Sem locations geradas o progresso continua a ser reportado por CFI.
        }

        if (cancelled) {
          book.destroy();
          return;
        }

        const rendition = book.renderTo(holder, {
          width: "100%",
          height: "100%",
          flow: "paginated",
          spread: "auto",
        });
        renditionRef.current = rendition;

        rendition.on("relocated", (location: EpubLocation) => {
          if (cancelled) return;
          const ratio = Number(location?.start?.percentage ?? 0);
          const nextProgress = Number.isFinite(ratio)
            ? Math.max(0, Math.min(100, Math.round(ratio * 100)))
            : 0;
          setProgress(nextProgress);
          setAtStart(Boolean(location?.atStart));
          setAtEnd(Boolean(location?.atEnd));
          if (location?.start?.cfi) {
            saveLater(nextProgress, { cfi: location.start.cfi });
          }
        });

        const storedCfi =
          typeof initialLocationRef.current?.cfi === "string"
            ? initialLocationRef.current.cfi
            : null;

        if (storedCfi) await rendition.display(storedCfi);
        else await rendition.display();

        if (cancelled) return;
        setReady(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      flushSave();
      renditionRef.current?.destroy();
      bookRef.current?.destroy();
      renditionRef.current = null;
      bookRef.current = null;
    };
  }, [fileUrl, saveLater, flushSave, attempt]);

  useEffect(() => {
    const holder = holderRef.current;
    if (!holder || typeof ResizeObserver === "undefined") return;

    let lastWidth = 0;
    let lastHeight = 0;
    const observer = new ResizeObserver(() => {
      const rendition = renditionRef.current;
      if (!rendition) return;
      const width = holder.clientWidth;
      const height = holder.clientHeight;
      if (width <= 0 || height <= 0) return;
      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;
      rendition.resize(width, height);
    });

    observer.observe(holder);
    return () => observer.disconnect();
  }, [attempt]);

  function goChapter(direction: "next" | "prev") {
    const rendition = renditionRef.current;
    if (!rendition) return;
    const move = direction === "next" ? rendition.next() : rendition.prev();
    void move.catch(() => {});
  }

  function retry() {
    setFailed(false);
    setReady(false);
    setProgress(initialProgress);
    setAttempt((current) => current + 1);
  }

  const controls = (
    <>
      <ReaderControlButton
        onClick={() => goChapter("prev")}
        label={dict.books.prevChapter}
        disabled={failed || !ready || atStart}
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </ReaderControlButton>
      <ReaderControlButton
        onClick={() => goChapter("next")}
        label={dict.books.nextChapter}
        disabled={failed || !ready || atEnd}
      >
        <ChevronRight size={16} aria-hidden="true" />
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

      <div className="relative min-h-0 flex-1 bg-ink-900">
        {failed ? (
          <div className="flex h-full items-center justify-center px-4">
            <div className="w-full max-w-3xl">
              <ErrorState
                title={dict.books.fileLoadError}
                description={dict.common.errorDescription}
                retryLabel={dict.common.retry}
                onRetry={retry}
              />
            </div>
          </div>
        ) : (
          <>
            <div
              ref={holderRef}
              aria-label={title}
              className="absolute inset-0"
            />
            {!ready && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink-950/85 px-4 backdrop-blur-sm">
                <Skeleton className="h-4 w-48" />
                <p className="text-sm text-mist-400">
                  {dict.books.loadingReader}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
