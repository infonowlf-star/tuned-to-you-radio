import { Play } from "lucide-react";

/** Pastel card colours taken from the Spotify radio reference. */
export const PASTELS = ["#9fa8ff", "#f48eb8", "#e47ca4", "#fce871", "#8fd3ff", "#9be7b4"];

/** Spotify radio/mix card: pastel square, three overlapping round photos, badge, title. */
export function PastelMixCard({ index, badge, title, images, sub, onClick }: {
  index: number; badge: string; title: string; images: string[]; sub: string; onClick: () => void;
}) {
  const [main, left, right] = [images[0], images[1] || images[0], images[2] || images[0]];
  return (
    <button onClick={onClick} className="rn-card group w-[calc((100vw-48px)/2.85)] min-w-[105px] max-w-[130px] shrink-0 snap-start text-left sm:w-[140px] sm:max-w-none md:w-[155px] lg:w-[165px] lg:rounded-md lg:p-3 lg:hover:bg-muted">
      <div className="relative aspect-square w-full overflow-hidden rounded-md shadow-card" style={{ background: PASTELS[index % PASTELS.length] }}>
        <span className="absolute right-2 top-1.5 text-[8px] font-extrabold tracking-widest text-background lg:text-[10px]">{badge}</span>
        <div className="absolute inset-x-0 top-[20%] flex items-center justify-center">
          {left && <img src={left} alt="" loading="lazy" className="-mr-[12%] h-auto w-[34%] rounded-full object-cover aspect-square" />}
          {main && <img src={main} alt="" loading="lazy" className="relative z-10 w-[46%] rounded-full object-cover aspect-square shadow-lg" />}
          {right && <img src={right} alt="" loading="lazy" className="-ml-[12%] w-[34%] rounded-full object-cover aspect-square" />}
        </div>
        <span className="absolute bottom-1.5 left-2 right-2 truncate text-[13px] font-extrabold text-background lg:text-base">{title}</span>
        <span className="absolute bottom-2 right-2 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-[15px] text-muted-foreground lg:text-[12.5px]">{sub}</p>
    </button>
  );
}
