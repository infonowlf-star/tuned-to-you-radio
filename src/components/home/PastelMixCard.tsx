import { Play } from "lucide-react";

/** Pastel card colours taken from the Spotify radio reference. */
export const PASTELS = ["#9fa8ff", "#f48eb8", "#e47ca4", "#fce871", "#8fd3ff", "#9be7b4"];

/**
 * Spotify-style pastel card.
 * - mix: three overlapping round photos (radio, mixes, top picks)
 * - album: album artwork centred on the pastel square
 * - song: one round artist photo centred, song name on the card
 */
export function PastelMixCard({ index, badge, title, images, sub, onClick, variant = "mix" }: {
  index: number; badge: string; title: string; images: string[]; sub: string; onClick: () => void;
  variant?: "mix" | "album" | "song" | "topMix";
}) {
  if (variant === "topMix") {
    const BANNERS = ["#ffc9c9", "#c9f0cf", "#7fb2f0", "#d4d4d8", "#fce871", "#f48eb8"];
    return (
      <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/2.4)] min-w-[130px] max-w-[160px] shrink-0 snap-start text-left sm:w-[160px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
        <div className="relative aspect-square w-full overflow-hidden rounded-md bg-secondary shadow-card">
          <img src={images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 h-3 w-3 rounded-full" style={{ background: BANNERS[index % BANNERS.length] }} />
          <span className="absolute bottom-[12%] left-0 right-[8%] flex items-center">
            <span className="h-7 w-1.5 shrink-0" style={{ background: BANNERS[index % BANNERS.length] }} />
            <span className="ml-1.5 flex h-7 min-w-0 flex-1 items-center truncate px-1.5 text-[14px] font-bold text-background" style={{ background: BANNERS[index % BANNERS.length] }}>{title}</span>
          </span>
          <span className="absolute bottom-2 right-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-[17px] text-muted-foreground">{sub}</p>
      </button>
    );
  }
  const [main, left, right] = [images[0], images[1] || images[0], images[2] || images[0]];
  return (
    <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/2.85)] min-w-[105px] max-w-[130px] shrink-0 snap-start text-left sm:w-[140px] sm:max-w-none md:w-[155px] lg:w-[180px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
      <div className="relative aspect-square w-full overflow-hidden rounded-md shadow-card" style={{ background: PASTELS[index % PASTELS.length] }}>
        <span className="absolute right-2 top-1.5 text-[8px] font-extrabold tracking-widest text-background lg:text-[10px]">{badge}</span>
        {variant === "mix" && (
          <div className="absolute inset-x-0 top-[20%] flex items-center justify-center">
            <img src={left} alt="" loading="lazy" className="-mr-[12%] aspect-square w-[34%] rounded-full object-cover" />
            <img src={main} alt="" loading="lazy" className="relative z-10 aspect-square w-[46%] rounded-full object-cover shadow-lg" />
            <img src={right} alt="" loading="lazy" className="-ml-[12%] aspect-square w-[34%] rounded-full object-cover" />
          </div>
        )}
        {variant === "album" && (
          <div className="absolute inset-x-0 top-[14%] flex justify-center">
            <img src={main} alt="" loading="lazy" className="aspect-square w-[56%] rounded-sm object-cover shadow-xl" />
          </div>
        )}
        {variant === "song" && (
          <div className="absolute inset-x-0 top-[16%] flex justify-center">
            <img src={main} alt="" loading="lazy" className="aspect-square w-[52%] rounded-full object-cover shadow-xl" />
          </div>
        )}
        <span className="absolute bottom-1.5 left-2 right-2 truncate text-[13px] font-extrabold text-background lg:text-base">{title}</span>
        <span className="absolute bottom-2 right-2 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[15px] text-muted-foreground lg:text-[13px] lg:leading-[17px]">{sub}</p>
    </button>
  );
}
