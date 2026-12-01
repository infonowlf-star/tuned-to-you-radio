import { useQuery } from "@tanstack/react-query";
import { Play, Plus, MoreHorizontal } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { getPodcastEpisodes, type PodcastEpisode } from "@/services/pipedPodcasts";
import type { Track } from "@/data/mockData";
import { toast } from "sonner";

const toTrack = (e: PodcastEpisode): Track => ({
  id: `yt-${e.videoId}`,
  title: e.title,
  artist: e.show,
  album: "Podcast",
  artwork: `https://i.ytimg.com/vi/${e.videoId}/hqdefault.jpg`,
  duration: e.durationSec,
  youtubeId: e.videoId,
} as Track);

export function PodcastRow() {
  const { playCollection } = usePlayer();
  const { data = [] } = useQuery({
    queryKey: ["home-podcasts"],
    queryFn: getPodcastEpisodes,
    staleTime: 6 * 60 * 60 * 1000,
  });

  if (!data.length) return null;
  const tracks = data.map(toTrack);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold tracking-tight text-foreground">Podcasts & Shows</h2>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide">
        {data.map((ep, i) => (
          <div
            key={ep.videoId}
            className="w-[calc(100vw-32px)] shrink-0 snap-start rounded-2xl bg-card/80 p-3.5 border border-border/40 shadow-sm"
          >
            {/* Top row: Left artwork + Right metadata */}
            <div className="flex gap-3">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-secondary">
                <img
                  src={tracks[i].artwork}
                  alt={ep.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
                <div>
                  <h3 className="line-clamp-1 text-[15px] font-bold text-foreground leading-tight">
                    {ep.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-[13px] font-semibold text-foreground/80">
                    {ep.show}
                  </p>
                </div>
                <p className="line-clamp-2 text-[12px] leading-snug text-muted-foreground">
                  Episode of {ep.show}. Listen to this podcast discussion now on routenet.
                </p>
              </div>
            </div>

            {/* Bottom action row: + , ···, date/duration, Play button */}
            <div className="mt-3.5 flex items-center justify-between border-t border-border/30 pt-2.5">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toast.success("Added to your episodes")}
                  aria-label="Add episode"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-border/60 text-foreground/80 hover:text-foreground"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  onClick={() => toast.info(ep.title)}
                  aria-label="More options"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[12px] font-medium text-muted-foreground">
                  {[ep.uploaded, ep.durationSec ? `${Math.round(ep.durationSec / 60)} min` : ""].filter(Boolean).join(" • ")}
                </span>
                <button
                  onClick={() => playCollection(tracks, i)}
                  aria-label={`Play ${ep.title}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background shadow-md transition-transform hover:scale-105 active:scale-95"
                >
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
