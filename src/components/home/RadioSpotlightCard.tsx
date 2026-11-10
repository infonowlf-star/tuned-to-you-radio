import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Loader2, Radio } from "lucide-react";
import type { Track } from "@/data/mockData";
import { ytSongs } from "@/services/youtubeHome";

const GENRES = [
  { name: "Afrobeats", from: "from-amber-500", to: "to-rose-700", blurb: "Non-stop Afro hits, picked for you" },
  { name: "Hip Hop", from: "from-red-600", to: "to-zinc-900", blurb: "Hard beats and big verses" },
  { name: "Lo-Fi", from: "from-sky-500", to: "to-indigo-900", blurb: "Chill beats to focus and relax" },
  { name: "Amapiano", from: "from-emerald-500", to: "to-teal-900", blurb: "Log drums all night long" },
  { name: "R&B", from: "from-fuchsia-600", to: "to-purple-950", blurb: "Smooth vocals, late-night vibes" },
  { name: "Pop", from: "from-pink-500", to: "to-orange-700", blurb: "Today's biggest pop songs" },
];

export function RadioSpotlightCard({ index, onPlay }: { index: number; onPlay: (t: Track, src: Track[]) => void }) {
  const g = GENRES[index % GENRES.length];
  const [songs, setSongs] = useState<Track[] | null>(null);
  const [loading, setLoading] = useState(false);

  const start = async () => {
    let list = songs;
    if (!list) {
      setLoading(true);
      list = await ytSongs(`${g.name} hits`, 15).catch(() => []);
      setLoading(false);
      setSongs(list);
    }
    if (list?.length) onPlay(list[0], list);
  };

  return (
    <section className={`overflow-hidden rounded-2xl bg-gradient-to-br ${g.from} ${g.to} p-4 shadow-elevated lg:p-6`}>
      <div className="flex items-center gap-4">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-foreground/10 ring-4 ring-foreground/20 lg:h-32 lg:w-32">
          <Radio className="h-10 w-10 text-foreground lg:h-14 lg:w-14" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-foreground/70">Genre radio</p>
          <h3 className="text-xl font-extrabold text-foreground lg:text-3xl">{g.name} Radio</h3>
          <p className="mt-1 line-clamp-2 text-xs text-foreground/80 lg:text-sm">{g.blurb}</p>
        </div>
        <motion.button whileTap={{ scale: 0.9 }} onClick={start} aria-label={`Play ${g.name} radio`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow lg:h-14 lg:w-14">
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="ml-0.5 h-5 w-5" fill="currentColor" />}
        </motion.button>
      </div>
      <AnimatePresence>
        {songs && songs.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="scrollbar-hide mt-4 flex gap-3 overflow-x-auto">
            {songs.map((t, i) => (
              <motion.button key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                onClick={() => onPlay(t, songs)} className="w-28 shrink-0 text-left lg:w-36">
                <img src={t.artwork} alt="" loading="lazy" className="rn-art aspect-square w-full object-cover shadow-card" />
                <p className="mt-1 truncate text-[11px] font-semibold text-foreground">{t.title}</p>
                <p className="truncate text-[10px] text-foreground/70">{t.artist}</p>
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
