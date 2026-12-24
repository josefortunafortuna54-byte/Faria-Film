"use client";

import { useRef, type SyntheticEvent } from "react";
import { upsertWatchProgress } from "@/lib/actions/history";
import type { PlayerContent } from "./youtube-player";

type Props = {
  url: string;
  title: string;
  trackProgress?: boolean;
  content?: PlayerContent;
};

const REPORT_INTERVAL_SECONDS = 10;
const PREVIEW_SECONDS = 15;

/** Reproduz um vídeo do bucket `media` (HTML5) com registo de progresso. */
export function FilePlayer({ url, title, trackProgress = false, content }: Props) {
  const lastReportRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewingRef = useRef(false);
  const userStartedRef = useRef(false);
  const mutedByPreviewRef = useRef(false);

  // Pré-visualização tipo Netflix: ao passar o mouse arranca em mudo.
  function startPreview() {
    const video = videoRef.current;
    if (!video || userStartedRef.current || previewingRef.current) return;
    previewingRef.current = true;
    mutedByPreviewRef.current = !video.muted;
    video.muted = true;
    video.currentTime = 0;
    void video.play().catch(() => {
      previewingRef.current = false;
    });
  }

  function stopPreview() {
    const video = videoRef.current;
    if (!video || !previewingRef.current) return;
    previewingRef.current = false;
    video.pause();
    video.currentTime = 0;
    if (mutedByPreviewRef.current) {
      video.muted = false;
      mutedByPreviewRef.current = false;
    }
  }

  // O utilizador passou a controlar o vídeo: o preview desliga-se.
  function takeOver() {
    userStartedRef.current = true;
    if (previewingRef.current) {
      previewingRef.current = false;
      const video = videoRef.current;
      if (video && mutedByPreviewRef.current) {
        video.muted = false;
        mutedByPreviewRef.current = false;
      }
    }
  }

  function onTimeUpdate(event: SyntheticEvent<HTMLVideoElement>) {
    const video = event.currentTarget;

    if (previewingRef.current) {
      if (video.currentTime >= PREVIEW_SECONDS) stopPreview();
      return;
    }

    if (!trackProgress || !content) return;
    const current = Math.round(video.currentTime);
    const duration = Math.round(video.duration || 0);
    if (current < 1) return;

    const reported = lastReportRef.current;
    if (
      reported > 0 &&
      current >= reported &&
      current - reported < REPORT_INTERVAL_SECONDS
    ) {
      return;
    }

    lastReportRef.current = current;
    void upsertWatchProgress({
      contentType: content.type,
      contentId: content.id,
      progressSeconds: current,
      durationSeconds: duration,
      titleSnapshot: content.title,
      imageSnapshot: content.imagePath,
    });
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      <video
        ref={videoRef}
        src={url}
        aria-label={title}
        controls
        controlsList="nodownload"
        playsInline
        preload="metadata"
        onMouseEnter={startPreview}
        onMouseLeave={stopPreview}
        onPointerDown={takeOver}
        onKeyDown={takeOver}
        onTimeUpdate={onTimeUpdate}
        onContextMenu={(event) => event.preventDefault()}
        className="absolute inset-0 h-full w-full cursor-pointer"
      />
    </div>
  );
}
