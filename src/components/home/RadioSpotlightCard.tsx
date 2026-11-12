import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Play, Loader2 } from "lucide-react";
import type { Track } from "@/data/mockData";
import { ytSongs } from "@/services/youtubeHome";

const GENRES = [
  { name: "Afrobeats", blurb: "Non-stop Afro hits, picked for you" },
  { name: "Hip Hop", blurb: "Hard beats and big verses" },
  { name: "Lo-Fi", blurb: "Chill beats to focus and relax" },
  { name: "Amapiano", blurb: "Log drums all night long" },
  { name: "R&B", blurb: "Smooth vocals, late-night vibes" },
  { name: "Pop", blurb: "Today's biggest pop songs" },
];
const CLIP_SECONDS = 15;

/** Square video card: plays a muted 15s clip of each song, then slides to the next. */
export function RadioSpotlightCard({ index, onPlay }: { index: number; onPlay: (t: Track, src: Track[]) => void }) {
  const g = GENRES[index % GENRES.length];
  const [songs, setSongs] = useState<Track[]>([]);
  const [pos, setPos] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    ytSongs(`${g.name} official music video`, 12).catch(() => []).then((l) => {
      if (!alive) return;
      setSongs((l || []).filter((t) => t.youtubeId)); setLoading(false);
    });
    return () => { alive = false; };
  }, [g.name]);

  useEffect(() => {
    if (songs.length < 2) return;
    const id = setTimeout(() => setPos((p) => (p + 1) % songs.length), CLIP_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [pos, songs.length]);

  const cur = songs[pos];
  const start = 45;

  return (
    <section className="w-full max-w-[420px]">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Genre radio</p>
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted shadow-elevated">
        {loading && <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
        {cur && (
          <motion.div key={cur.id} initial={{ x: "100%" }} animate={{ x: 0 }} transition={{ duration: 0.5, ease: "easeOut" }} className="absolute inset-0">
            <img src={cur.artwork} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <iframe
              title={cur.title}
              className="pointer-events-none absolute left-1/2 top-1/2 h-full w-[178%] -translate-x-1/2 -translate-y-1/2"
              src={`https://www.youtube-nocookie.com/embed/${cur.youtubeId}?autoplay=1&mute=1&controls=0&playsinline=1&modestbranding=1&rel=0&start=${start}&end=${start + CLIP_SECONDS}`}
              allow="autoplay; encrypted-media"
            />
          </motion.div>
        )}
        <div className="absolute inset-x-0 top-0 flex gap-1 p-2">
          {songs.map((s, i) => (
            <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-foreground/30">
              {i === pos && <motion.div key={pos} className="h-full bg-foreground" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: CLIP_SECONDS, ease: "linear" }} />}
              {i < pos && <div className="h-full w-full bg-foreground" />}
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 bg-gradient-to-t from-background/90 to-transparent p-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-extrabold text-foreground">{g.name} Radio</h3>
            <p className="truncate text-xs text-foreground/80">{cur ? `${cur.title} · ${cur.artist}` : g.blurb}</p>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} disabled={!cur} onClick={() => cur && onPlay(cur, songs.slice(pos).concat(songs.slice(0, pos)))}
            aria-label={`Play ${g.name} radio`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow">
            <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
