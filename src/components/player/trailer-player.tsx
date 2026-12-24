"use client";

import { extractYouTubeId } from "@/lib/format";
import { YoutubePlayer } from "./youtube-player";

type Props = {
  url: string | null;
  title: string;
};

/**
 * Reproduz um trailer: URL do YouTube (iframe) ou ficheiro direto
 * (bucket público `trailers`). Sem registo de progresso.
 */
export function TrailerPlayer({ url, title }: Props) {
  if (!url) return null;

  if (extractYouTubeId(url)) {
    return <YoutubePlayer url={url} title={title} />;
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
      <video
        src={url}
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
