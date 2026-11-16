import { Play } from "lucide-react";

/** Pastel card colours taken from the Spotify radio reference. */
export const PASTELS = ["#9fa8ff", "#f48eb8", "#e47ca4", "#fce871", "#8fd3ff", "#9be7b4"];

/** Spotify "top mixes" banner colours: light strip + deeper accent bar. */
export const BANNERS = [
  { bg: "#ffc9c9", bar: "#ff6b6b" }, { bg: "#c9f0cf", bar: "#3ecf6a" }, { bg: "#7fb2f0", bar: "#2f6fd6" },
  { bg: "#d4d4d8", bar: "#8a8a93" }, { bg: "#fce871", bar: "#e0b400" }, { bg: "#f9b8d6", bar: "#e0478f" },
  { bg: "#d8b4fe", bar: "#8b5cf6" }, { bg: "#fed7aa", bar: "#f97316" }, { bg: "#a5f3fc", bar: "#0e9fb3" },
  { bg: "#bbf7d0", bar: "#16a34a" }, { bg: "#fecdd3", bar: "#e11d48" }, { bg: "#fef08a", bar: "#ca8a04" },
];
/** Stable pseudo-random colour per card so rows look varied but don't flicker. */
export function bannerIndex(seed: string, index: number) {
  let h = index * 31;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) >>> 0;
  return h % BANNERS.length;
}

/** Stable random card layout so cards in one row don't all look the same. */
export function pickVariant(seed: string, index: number): "topMix" | "mix" | "album" {
  const v = ["topMix", "mix", "album"] as const;
  return v[(bannerIndex(seed, index) + index) % 3];
}

/**
 * Spotify-style pastel card.
 * - mix: three overlapping round photos (radio, mixes, top picks)
 * - album: album artwork centred on the pastel square
 * - song: one round artist photo centred, song name on the card
 */
export function PastelMixCard({ index, badge, title, images, sub, onClick, onPlay, variant = "mix" }: {
  index: number; badge: string; title: string; images: string[]; sub: string; onClick: () => void;
  /** Play button: starts playback without opening the page. */
  onPlay?: () => void;
  variant?: "mix" | "album" | "song" | "topMix";
}) {
  if (variant === "topMix") {
    const c = BANNERS[bannerIndex(title, index)];
    return (
      <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/2.4)] min-w-[130px] max-w-[160px] shrink-0 snap-start text-left sm:w-[160px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
        <div className="relative aspect-square w-full overflow-hidden rounded-md bg-secondary shadow-card">
          <img src={images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 h-3 w-3 rounded-full" style={{ background: c.bar }} />
          <span className="absolute bottom-[12%] left-0 right-[8%] flex items-center">
            <span className="h-7 w-1.5 shrink-0" style={{ background: c.bar }} />
            <span className="ml-1.5 flex h-7 min-w-0 flex-1 items-center truncate px-1.5 text-[14px] font-bold text-background" style={{ background: c.bg }}>{title}</span>
          </span>
          <span role="button" tabIndex={0} aria-label={`Play ${title}`} onClick={(e) => { e.stopPropagation(); (onPlay ?? onClick)(); }} className={`absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-all ${onPlay ? "opacity-100 lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"}`}>
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-[17px] text-muted-foreground">{sub}</p>
      </button>
    );
  }
  const [main, left, right] = [images[0], images[1] || images[0], images[2] || images[0]];
  return (
    <button onClick={onClick} className="rn-card group w-[calc((100vw-44px)/2.2)] min-w-[140px] max-w-[175px] shrink-0 snap-start text-left sm:w-[140px] sm:max-w-none md:w-[155px] lg:w-[180px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
      <div className="relative aspect-square w-full overflow-hidden rounded-md shadow-card" style={{ background: BANNERS[bannerIndex(title, index)].bg }}>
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
        <span role="button" tabIndex={0} aria-label={`Play ${title}`} onClick={(e) => { e.stopPropagation(); (onPlay ?? onClick)(); }} className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-all ${onPlay ? "opacity-100 lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"}`}>
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[15px] text-muted-foreground lg:text-[13px] lg:leading-[17px]">{sub}</p>
    </button>
  );
}
