import { useQuery } from "@tanstack/react-query";
import { Play } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { getPodcastEpisodes, type PodcastEpisode } from "@/services/pipedPodcasts";
import type { Track } from "@/data/mockData";

const toTrack = (e: PodcastEpisode): Track => ({
  id: `yt-${e.videoId}`, title: e.title, artist: e.show, album: "Podcast",
  artwork: `https://i.ytimg.com/vi/${e.videoId}/hqdefault.jpg`, duration: e.durationSec, youtubeId: e.videoId,
} as Track);

/** Real podcast episodes from YouTube, Spotify episode-card style. */
export function PodcastRow() {
  const { playCollection } = usePlayer();
  const { data = [] } = useQuery({ queryKey: ["home-podcasts"], queryFn: getPodcastEpisodes, staleTime: 6 * 60 * 60 * 1000 });
  if (!data.length) return null;
  const tracks = data.map(toTrack);
  return (
    <section>
      <h2 className="mb-3 text-[20px] font-bold tracking-tight text-foreground lg:text-2xl">Podcast episodes for you</h2>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 scrollbar-hide lg:mx-0 lg:px-0">
        {data.map((e, i) => (
          <button key={e.videoId} onClick={() => playCollection(tracks, i)} className="group w-[150px] shrink-0 snap-start rounded-md text-left lg:w-[190px] lg:p-3 lg:hover:bg-muted">
            <div className="relative aspect-square overflow-hidden rounded-md bg-secondary">
              <img src={tracks[i].artwork} alt="" loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl lg:opacity-0 lg:group-hover:opacity-100">
                <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
              </span>
            </div>
            <p className="mt-2 line-clamp-2 text-[13px] font-semibold leading-snug text-foreground lg:text-[15px]">
              {i < 2 && <span className="mr-1 inline-block h-2 w-2 rounded-full bg-primary align-middle" />}{e.title}
            </p>
            <p className="mt-1 truncate text-[12px] text-muted-foreground">{[e.uploaded, e.durationSec ? `${Math.round(e.durationSec / 60)} min` : ""].filter(Boolean).join(" • ")}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
