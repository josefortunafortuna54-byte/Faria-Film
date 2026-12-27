"use client";

import { useEffect, useRef } from "react";
import { MonitorPlay } from "lucide-react";
import { useDict } from "@/i18n/LocaleProvider";
import { extractYouTubeId } from "@/lib/format";
import { upsertWatchProgress } from "@/lib/actions/history";

export type PlayerContent = {
  type: "movie" | "episode";
  id: string;
  title: string;
  imagePath: string | null;
};

type Props = {
  url: string | null;
  title: string;
  trackProgress?: boolean;
  content?: PlayerContent;
  autoplay?: boolean;
};

const REPORT_INTERVAL_SECONDS = 10;
const YOUTUBE_ORIGINS = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];

export function YoutubePlayer({ url, title, trackProgress = false, content, autoplay = false }: Props) {
  const dict = useDict();
  const videoId = url ? extractYouTubeId(url) : null;
  const frameRef = useRef<HTMLIFrameElement>(null);
  const lastReportRef = useRef(0);

  const canTrack = Boolean(trackProgress && content && videoId);

  useEffect(() => {
    if (!canTrack || !content || !videoId) return;

    function report(progressSeconds: number, durationSeconds: number) {
      if (!content) return;
      void upsertWatchProgress({
        contentType: content.type,
        contentId: content.id,
        progressSeconds,
        durationSeconds,
        titleSnapshot: content.title,
        imageSnapshot: content.imagePath,
      });
    }

    function handleMessage(event: MessageEvent) {
      if (!YOUTUBE_ORIGINS.includes(event.origin)) return;
      const data: unknown = event.data;
      if (!data || typeof data !== "object") return;

      const payload = data as {
        id?: unknown;
        info?: { currentTime?: unknown; duration?: unknown };
      };
      if (typeof payload.id === "string" && payload.id !== videoId) return;

      const info = payload.info;
      if (!info || typeof info.currentTime !== "number") return;

      const current = Math.round(info.currentTime);
      const duration =
        typeof info.duration === "number" ? Math.round(info.duration) : 0;
      if (current < 1) return;

      const reported = lastReportRef.current;
      // Só reporta após ~10 s de reprodução (ou quando o vídeo recomeça).
      if (reported > 0 && current >= reported && current - reported < REPORT_INTERVAL_SECONDS) {
        return;
      }

      lastReportRef.current = current;
      report(current, duration);
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [canTrack, content, videoId]);

  function handleFrameLoad() {
    if (!canTrack || !videoId) return;
    const frame = frameRef.current;
    try {
      frame?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: videoId }),
        "*",
      );
    } catch {
      // Origem cruzada do iframe — ignorar.
    }
  }

  if (!videoId) {
    return (
      <div
        role="status"
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 bg-ink-900/60 px-6 text-center"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink-700 text-mist-400">
          <MonitorPlay size={26} aria-hidden="true" />
        </span>
        <p className="text-base font-semibold text-white">
          {dict.streaming.invalidVideo}
        </p>
      </div>
    );
  }

  const embedSrc = `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1${autoplay ? "&autoplay=1" : ""}`;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      <iframe
        ref={frameRef}
        src={embedSrc}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        onLoad={handleFrameLoad}
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  );
}
