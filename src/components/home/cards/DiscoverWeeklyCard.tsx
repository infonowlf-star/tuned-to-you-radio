import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface DiscoverWeeklyCardProps {
  title?: string;
  subtitle?: string;
  coverImage?: string;
  onPlay: () => void;
  className?: string;
}

export function DiscoverWeeklyCard({
  title = "Discover Weekly",
  subtitle = "Your shortcut to hidden gems, deep cuts, and new releases.",
  coverImage,
  onPlay,
  className,
}: DiscoverWeeklyCardProps) {
  return (
    <div className={cn("group w-[calc((100vw-56px)/2.4)] min-w-[155px] max-w-[190px] shrink-0 snap-start text-left select-none", className)}>
      <button
        onClick={onPlay}
        aria-label={`Play ${title}`}
        className="relative block aspect-square w-full overflow-hidden rounded-[8px] bg-neutral-900 shadow-card transition-transform duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {coverImage ? (
          <img
            src={coverImage}
            alt={title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          /* High-impact typographic artwork inspired by image-6 */
          <div className="relative h-full w-full bg-gradient-to-br from-[#121212] via-[#22172b] to-[#450a24] p-3 flex flex-col justify-between">
            {/* Spotify emblem top left */}
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white/80" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M7 9.5c3-0.5 6.5-0.3 9.5 1.2M7.5 12.5c2.5-0.4 5.5-0.2 8 1M8 15.5c2-0.3 4.5-0.1 6.5 0.8" stroke="black" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </svg>
            <div className="space-y-0.5">
              <h3 className="text-[20px] sm:text-[22px] font-black leading-[1.0] tracking-tighter text-white uppercase italic drop-shadow-md">
                DISCOVER<br />WEEKLY
              </h3>
            </div>
          </div>
        )}

        {/* Circular Green Play FAB with Black Play Icon (matching image-6) */}
        <div className="absolute bottom-2.5 right-2.5 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#1ed760] text-black opacity-0 shadow-xl transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-black text-black" />
        </div>
      </button>

      {/* Typography under artwork */}
      <p className="mt-2 line-clamp-1 text-[14px] font-bold text-foreground">{title}</p>
      <p className="mt-0.5 line-clamp-2 text-[12px] font-medium leading-[16px] text-muted-foreground">
        {subtitle}
      </p>
    </div>
  );
}
