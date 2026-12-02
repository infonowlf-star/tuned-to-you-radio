import { useState } from "react";
import { Check, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { toTitleCase } from "@/utils/toTitleCase";
import type { Track } from "@/data/mockData";
import { getArtistTopTracks, resolveArtistId, transformTrack } from "@/services/deezer";

const ARTIST_BANNER_CLASSES = ["bg-primary", "bg-accent", "bg-secondary", "bg-destructive", "bg-muted"];

function pickBannerClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return ARTIST_BANNER_CLASSES[Math.abs(hash) % ARTIST_BANNER_CLASSES.length];
}

interface ThisIsCardProps {
  artistName: string;
  artistImage?: string;
  onPlayTracks: (tracks: Track[]) => void;
  className?: string;
}

export function ThisIsCard({ artistName, artistImage, onPlayTracks, className }: ThisIsCardProps) {
  const [loading, setLoading] = useState(false);
  const bannerClass = pickBannerClass(artistName);

  const handlePlayArtistExclusively = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const id = await resolveArtistId(artistName);
      if (!id) return;
      const rows = await getArtistTopTracks(id, 30);
      const tracks = (rows as any[]).map(transformTrack) as Track[];
      if (tracks.length > 0) onPlayTracks(tracks);
    } catch {
      // Keep the card available if the artist lookup is temporarily unavailable.
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("group w-[calc((100vw-56px)/2.4)] min-w-[155px] max-w-[195px] shrink-0 snap-start select-none text-left", className)}>
      <button
        onClick={handlePlayArtistExclusively}
        aria-label={`Play This Is ${artistName}`}
        disabled={loading}
        className="relative block aspect-square w-full overflow-hidden rounded-[8px] bg-card shadow-card transition-transform duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div className="absolute inset-x-0 top-0 flex h-[52%] flex-col justify-between bg-foreground p-2.5">
          <div className="flex items-center justify-between">
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current text-background" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M7 9.5c3-.5 6.5-.3 9.5 1.2M7.5 12.5c2.5-.4 5.5-.2 8 1M8 15.5c2-.3 4.5-.1 6.5.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </svg>
            <span className="font-sans text-[15px] font-black uppercase text-background">THIS IS</span>
            <div className="w-4" />
          </div>
        </div>

        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="h-[54%] w-[54%] overflow-hidden rounded-[3px] border border-border/40 bg-muted shadow-md">
            {artistImage ? (
              <img src={artistImage} alt={artistName} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            ) : null}
          </div>
        </div>

        <div className={cn("absolute inset-x-0 bottom-0 flex h-[48%] items-end justify-center px-2 pb-2.5 text-background", bannerClass)}>
          <p className="line-clamp-1 text-center text-[13px] font-black sm:text-[14px]">{artistName}</p>
        </div>

        <div className="absolute bottom-2 right-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-card transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        </div>
      </button>

      <p className="mt-2 line-clamp-1 text-[14px] font-bold text-foreground">This Is {toTitleCase(artistName)}</p>
      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
        <span className="font-semibold text-foreground/90">Playlist added</span>
      </div>
    </div>
  );
}