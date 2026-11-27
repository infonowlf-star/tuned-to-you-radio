import { Play } from "lucide-react";

/** Red-family card colours using the app's semantic theme tokens. */
export const PASTELS = ["hsl(var(--primary))", "hsl(var(--primary) / 0.9)", "hsl(var(--destructive))", "hsl(var(--primary) / 0.75)", "hsl(var(--destructive) / 0.85)", "hsl(var(--primary) / 0.6)"];

/** Red-family banner treatments for mixes and album cards. */
export const BANNERS = [
  { bg: "bg-gradient-to-br from-primary via-primary/80 to-destructive", bar: "bg-destructive" },
  { bg: "bg-gradient-to-br from-destructive via-primary/90 to-primary/70", bar: "bg-primary" },
  { bg: "bg-gradient-to-br from-primary/90 via-destructive to-primary/75", bar: "bg-destructive/90" },
  { bg: "bg-gradient-to-br from-destructive/90 via-primary/80 to-destructive/70", bar: "bg-primary/90" },
  { bg: "bg-gradient-to-br from-primary/80 via-destructive/90 to-primary/60", bar: "bg-destructive" },
  { bg: "bg-gradient-to-br from-destructive via-primary/75 to-destructive/80", bar: "bg-primary" },
  { bg: "bg-gradient-to-br from-primary via-destructive/85 to-primary/65", bar: "bg-destructive/90" },
  { bg: "bg-gradient-to-br from-destructive/80 via-primary/90 to-destructive/60", bar: "bg-primary/90" },
];
/** Daily Mix label colours (Spotify cyan / yellow / pink / green). */
const MIX_TAGS = ["bg-primary", "bg-destructive", "bg-primary/85", "bg-destructive/85", "bg-primary/70"];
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
          <span className={`absolute left-2 top-2 h-3.5 w-3.5 rounded-full ${tag}`} />
          <span className={`absolute bottom-[8%] left-[2%] px-1 text-[15px] font-extrabold leading-[22px] tracking-tight text-primary-foreground ${tag}`}>Daily Mix</span>
          <span className={`absolute bottom-0 right-0 px-1.5 text-[24px] font-black leading-[34px] tracking-tighter text-primary-foreground ${tag}`}>{num}</span>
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
          <span className={`h-7 w-1.5 shrink-0 ${c.bar}`} />
            <span className={`ml-1.5 flex h-7 min-w-0 flex-1 items-center truncate px-1.5 text-[14px] font-bold text-primary-foreground ${c.bg}`}>{title}</span>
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
    <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/1.84)] min-w-[164px] max-w-[210px] shrink-0 snap-start text-left sm:w-[170px] sm:max-w-none lg:w-[190px] lg:rounded-md lg:p-3 lg:transition-colors lg:hover:bg-muted">
      <div className={`relative aspect-square w-full overflow-hidden rounded-md shadow-card ${BANNERS[bannerIndex(title, index)].bg}`}>
        <span className="absolute left-2 top-2 h-3.5 w-3.5 rounded-full bg-black" />
        <span className="absolute right-2 top-2 text-[9px] font-extrabold uppercase tracking-[0.2em] text-black/85 lg:text-[10px]">{badge}</span>
        {variant === "mix" && (
          <div className="absolute inset-x-0 top-[19%] flex items-center justify-center">
            <img src={left} alt="" loading="lazy" className="-mr-[14%] aspect-square w-[36%] rounded-full object-cover" />
            <img src={main} alt="" loading="lazy" className="relative z-10 aspect-square w-[50%] rounded-full border-2 border-white object-cover shadow-lg" />
            <img src={right} alt="" loading="lazy" className="-ml-[14%] aspect-square w-[36%] rounded-full object-cover" />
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
        <span className="absolute bottom-2 left-2.5 right-2.5 truncate pr-11 text-[18px] font-extrabold leading-tight tracking-tight text-primary-foreground lg:text-[20px]">{title}</span>
        <span role="button" tabIndex={0} aria-label={`Play ${title}`} onClick={(e) => { e.stopPropagation(); (onPlay ?? onClick)(); }} className={`absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition-all ${onPlay ? "opacity-100 lg:translate-y-2 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"}`}>
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </span>
      </div>
      <p className="mt-2 line-clamp-3 text-[13px] leading-[17px] text-muted-foreground">{sub}</p>
    </button>
  );
}
