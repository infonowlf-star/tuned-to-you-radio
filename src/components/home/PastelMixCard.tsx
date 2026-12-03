import { Play } from "lucide-react";

/** Spotify-inspired card colours. */
export const PASTELS = ["#9fa8ff", "#f48eb8", "#e47ca4", "#fce871", "#8fd3ff", "#9be7b4"];

/** Red-family banner treatments for mixes and album cards. */
export const BANNERS = [
  { bg: "#85bcf0", bar: "#2f6fd6" },
  { bg: "#f49cb8", bar: "#e0478f" },
  { bg: "#f48c68", bar: "#e0522b" },
  { bg: "#f6ce46", bar: "#d9a400" },
  { bg: "#b39ddb", bar: "#7e57c2" },
  { bg: "#81c784", bar: "#2e9d43" },
  { bg: "#7fd6c8", bar: "#11a08c" },
  { bg: "#ffab91", bar: "#f4511e" },
];
/** Daily Mix label colours (Spotify cyan / yellow / pink / green). */
const MIX_TAGS = ["#1ee3f0", "#f5f03a", "#ff6fb5", "#7cf07c", "#ffa94d"];
/** Stable pseudo-random colour per card so rows look varied but don't flicker. */
export function bannerIndex(seed: string, index: number) {
  let h = index * 31;
  for (let i = 0; i < seed.length; i++) h = (h * 33 + seed.charCodeAt(i)) >>> 0;
  // Titles that differ by one character (Daily Mix 1 / 2 / 3) collide without
  // the index term, so fold the position in to spread colours across a row.
  return (h + index * 3) % BANNERS.length;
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
  variant?: "mix" | "album" | "song" | "topMix" | "dailyMix";
}) {
  if (variant === "dailyMix") {
    const tag = MIX_TAGS[index % MIX_TAGS.length];
    const num = String(index + 1).padStart(2, "0");
    return (
      <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/1.84)] min-w-[164px] max-w-[210px] shrink-0 snap-start text-left sm:w-[170px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
        <div className="relative aspect-square w-full overflow-hidden rounded-md bg-secondary">
          <img src={images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 h-3.5 w-3.5 rounded-full" style={{ background: tag }} />
          <span className="absolute bottom-[8%] left-[2%] px-1 text-[15px] font-extrabold leading-[22px] tracking-tight text-black" style={{ background: tag }}>Daily Mix</span>
          <span className="absolute bottom-0 right-0 px-1.5 text-[24px] font-black leading-[34px] tracking-tighter text-black" style={{ background: tag }}>{num}</span>
          <span role="button" tabIndex={0} aria-label={`Play ${title}`} onClick={(e) => { e.stopPropagation(); (onPlay ?? onClick)(); }} className="absolute bottom-12 right-2 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-[13px] leading-[17px] text-muted-foreground">{sub}</p>
      </button>
    );
  }
  if (variant === "topMix") {
    const c = BANNERS[bannerIndex(title, index)];
    return (
      <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/2.06)] min-w-[152px] max-w-[187px] shrink-0 snap-start text-left sm:w-[160px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
        <div className="relative aspect-square w-full overflow-hidden rounded-md bg-secondary shadow-card">
          <img src={images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute left-2 top-2 h-3 w-3 rounded-full" style={{ background: c.bar }} />
          <span className="absolute bottom-[12%] left-0 right-[3.5rem] flex items-center">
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
  const main = images[0] || "/placeholder.svg";
  return (
    <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/1.84)] min-w-[164px] max-w-[210px] shrink-0 snap-start text-left sm:w-[170px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
      <div className="relative aspect-square w-full overflow-hidden rounded-md bg-secondary shadow-card">
        <img src={main} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[600ms] group-hover:scale-[1.04]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        <span className="absolute right-2 top-2 rounded-sm bg-background/80 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-foreground lg:text-[10px]">{badge}</span>
        <span role="button" tabIndex={0} aria-label={`Play ${title}`} onClick={(e) => { e.stopPropagation(); (onPlay ?? onClick)(); }} className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-all ${onPlay ? "opacity-100 lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"}`}>
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </span>
      </div>
      <p className="mt-2 line-clamp-1 text-[14px] font-bold leading-[19px] text-foreground">{title}</p>
      <p className="mt-0.5 line-clamp-2 text-[13px] leading-[17px] text-muted-foreground">{sub}</p>
    </button>
  );
}
