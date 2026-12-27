"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { extractYouTubeId } from "@/lib/format";
import { YoutubePlayer } from "./youtube-player";

type Props = {
  url: string | null;
  title: string;
  poster?: string | null;
};

/**
 * Reproduz um trailer: URL do YouTube (iframe) ou ficheiro direto
 * (bucket público `trailers`). Sem registo de progresso.
 * Com `poster`, mostra a capa por cima até o utilizador carregar em play.
 */
export function TrailerPlayer({ url, title, poster }: Props) {
  const [started, setStarted] = useState(false);

  if (!url) return null;

  const youtubeId = extractYouTubeId(url);

  if (youtubeId) {
    if (poster && !started) {
      return (
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
          <Image
            src={poster}
            alt=""
            fill
            sizes="(max-width: 1024px) 100vw, 640px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/30" />
          <button
            type="button"
            onClick={() => setStarted(true)}
            aria-label={title}
            className="group absolute inset-0 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-black shadow-2xl transition-transform group-hover:scale-105 group-hover:bg-white">
              <Play size={26} fill="currentColor" aria-hidden="true" />
            </span>
          </button>
        </div>
      );
    }

    return <YoutubePlayer url={url} title={title} autoplay={started} />;
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      <video
        src={url}
        poster={poster ?? undefined}
        aria-label={title}
        controls
        controlsList="nodownload"
        playsInline
        preload="metadata"
        onContextMenu={(event) => event.preventDefault()}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
