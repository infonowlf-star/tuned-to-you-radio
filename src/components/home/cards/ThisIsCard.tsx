import { useState } from "react";
import { Play, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toTitleCase } from "@/utils/toTitleCase";
import type { Track } from "@/data/mockData";
import { resolveArtistId, getArtistTopTracks, transformTrack } from "@/services/deezer";

// Color palettes for the bottom two-tone block matching Spotify's editorial cards
const ARTIST_BANNER_COLORS = [
  "#ff5a36", // Coral red (as seen in screenshot)
  "#1db954", // Spotify green
  "#3d91f4", // Cobalt blue
  "#f472b6", // Pastel pink
  "#f59e0b", // Amber gold
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
  "#ec4899", // Fuchsia
];

function pickColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
    hash |= 0;
  }
  return ARTIST_BANNER_COLORS[Math.abs(hash) % ARTIST_BANNER_COLORS.length];
}

interface ThisIsCardProps {
  artistName: string;
  artistImage?: string;
  onPlayTracks: (tracks: Track[]) => void;
  className?: string;
}

export function ThisIsCard({ artistName, artistImage, onPlayTracks, className }: ThisIsCardProps) {
  const [loading, setLoading] = useState(false);
  const bannerColor = pickColor(artistName);

  const handlePlayArtistExclusively = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const id = await resolveArtistId(artistName);
      if (id) {
        const rows = await getArtistTopTracks(id, 30);
        const tracks = (rows as any[]).map(transformTrack) as Track[];
        if (tracks.length > 0) {
          onPlayTracks(tracks);
          return;
        }
      }
    } catch {
      // Fallback: search tracks by artist
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("group w-[calc((100vw-56px)/2.4)] min-w-[155px] max-w-[190px] shrink-0 snap-start text-left select-none", className)}>
      {/* Two-tone Card Frame */}
      <button
        onClick={handlePlayArtistExclusively}
        aria-label={`Play This Is ${artistName}`}
        className="relative block aspect-square w-full overflow-hidden rounded-[8px] bg-white shadow-card transition-transform duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {/* Top Half: Light background with Spotify logo and "THIS IS" */}
        <div className="absolute inset-x-0 top-0 h-[52%] bg-neutral-100 flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between">
            {/* Spotify emblem dot / logo */}
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-black" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M7 9.5c3-0.5 6.5-0.3 9.5 1.2M7.5 12.5c2.5-0.4 5.5-0.2 8 1M8 15.5c2-0.3 4.5-0.1 6.5 0.8" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </svg>
            <span className="text-[15px] font-black tracking-tight text-black uppercase font-sans">
              THIS IS
            </span>
            <div className="w-4" />
          </div>
        </div>

        {/* Center Square Artist Artwork */}
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="h-[54%] w-[54%] overflow-hidden rounded-[3px] shadow-md border border-black/10 bg-neutral-200">
            {artistImage ? (
              <img
                src={artistImage}
                alt={artistName}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="h-full w-full bg-neutral-300" />
            )}
          </div>
        </div>

        {/* Bottom Half: Solid Color Block with Artist Name */}
        <div
          className="absolute inset-x-0 bottom-0 h-[48%] flex items-end justify-center pb-2.5 px-2"
          style={{ backgroundColor: bannerColor }}
        >
          <p className="line-clamp-1 text-[13px] sm:text-[14px] font-black text-black tracking-tight text-center">
            {artistName}
          </p>
        </div>

        {/* Hover / Active Play Button Overlay */}
        <div className="absolute bottom-2 right-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-black text-white opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-4 w-4 fill-current text-white" />
        </div>
      </button>

      {/* Under-Card Typography */}
      <p className="mt-2 line-clamp-1 text-[14px] font-bold text-foreground">
        This Is {toTitleCase(artistName)}
      </p>
      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground font-medium">
        <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-black">
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
        <span className="text-foreground/90 font-semibold">Playlist added</span>
      </div>
    </div>
  );
}
