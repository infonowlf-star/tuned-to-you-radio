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
    <div className={cn("group w-[calc((100vw-56px)/2.4)] min-w-[155px] max-w-[195px] shrink-0 snap-start select-none text-left", className)}>
      <button
        onClick={onPlay}
        aria-label={`Play ${title}`}
        className="relative block aspect-square w-full overflow-hidden rounded-[8px] bg-card shadow-card transition-transform duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {coverImage ? (
          <img src={coverImage} alt={title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-background p-3">
            <svg viewBox="0 0 24 24" className="relative z-10 h-4 w-4 fill-current text-foreground/80" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M7 9.5c-0.5 6.5-0.3 9.5 1.2M7.5 12.5c2.5-.4 5.5-.2 8 1M8 15.5c2-.3 4.5-.1 6.5.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            </svg>
            <div aria-hidden="true" className="absolute right-0 top-8 flex h-2/3 items-center gap-1 opacity-90">
              <span className="h-3/4 w-5 rotate-6 bg-primary" />
              <span className="h-full w-7 -rotate-6 bg-accent" />
              <span className="h-2/3 w-5 rotate-3 bg-secondary" />
            </div>
            <h3 className="relative z-10 text-left text-[20px] font-black uppercase italic leading-none text-foreground sm:text-[22px]">
              DISCOVER<br />WEEKLY
            </h3>
          </div>
        )}

        <div className="absolute bottom-2.5 right-2.5 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-card transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </div>
      </button>

      <p className="mt-2 line-clamp-1 text-[14px] font-bold text-foreground">{title}</p>
      <p className="mt-0.5 line-clamp-2 text-[12px] font-medium leading-[16px] text-muted-foreground">{subtitle}</p>
    </div>
  );
}