import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
const SLIDE_SECONDS = 5;

/** Square artwork card: shows each song's cover for 5s, then slides to the next. */
export function RadioSpotlightCard({ index, onPlay }: { index: number; onPlay: (t: Track, src: Track[]) => void }) {
  const g = GENRES[index % GENRES.length];
  const [songs, setSongs] = useState<Track[]>([]);
  const [pos, setPos] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    ytSongs(`${g.name} hits`, 12).catch(() => []).then((l) => {
      if (!alive) return;
      setSongs((l || []).filter((t) => t.artwork)); setLoading(false);
    });
    return () => { alive = false; };
  }, [g.name]);

  useEffect(() => {
    if (songs.length < 2) return;
    const id = setTimeout(() => setPos((p) => (p + 1) % songs.length), SLIDE_SECONDS * 1000);
    return () => clearTimeout(id);
  }, [pos, songs.length]);

  const cur = songs[pos];

  return (
    <section className="w-full max-w-[300px]">
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Genre radio</p>
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted shadow-elevated">
        {loading && <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>}
        <AnimatePresence initial={false}>
          {cur && (
            <motion.img key={cur.id} src={cur.artwork} alt="" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ duration: 0.5, ease: "easeOut" }} className="absolute inset-0 h-full w-full object-cover" />
          )}
        </AnimatePresence>
        <div className="absolute inset-x-0 top-0 flex gap-1 p-2">
          {songs.map((s, i) => (
            <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-foreground/30">
              {i === pos && <motion.div key={pos} className="h-full bg-foreground" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: SLIDE_SECONDS, ease: "linear" }} />}
              {i < pos && <div className="h-full w-full bg-foreground" />}
            </div>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-2 bg-gradient-to-t from-background/90 to-transparent p-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-foreground">{g.name} Radio</h3>
            <p className="truncate text-[11px] text-foreground/80">{cur ? `${cur.title} · ${cur.artist}` : g.blurb}</p>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} disabled={!cur} onClick={() => cur && onPlay(cur, songs.slice(pos).concat(songs.slice(0, pos)))}
            aria-label={`Play ${g.name} radio`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow">
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
          </motion.button>
        </div>
      </div>
    </section>
  );
}
