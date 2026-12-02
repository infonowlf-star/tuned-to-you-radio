import { motion } from "framer-motion";
import { Play } from "lucide-react";
import type { Track } from "@/data/mockData";
import { useListeningHistory } from "@/hooks/useListeningHistory";

export function JumpBackIn({ onPlay }: { onPlay: (track: Track, source: Track[]) => void }) {
  const { history } = useListeningHistory();
  const tracks = history
    .filter((track, index, all) => track?.id && all.findIndex((item) => item.id === track.id) === index)
    .slice(0, 12);

  if (!tracks.length) {
    return (
      <section className="min-h-[140px]">
        <h2 className="mb-3 text-[22px] font-bold text-foreground">Jump Back In</h2>
        <p className="flex h-[96px] items-center text-[13px] text-muted-foreground">Your recently played songs will appear here.</p>
      </section>
    );
  }

  return (
    <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="min-h-[140px]">
      <h2 className="mb-3 text-[22px] font-bold text-foreground">Jump Back In</h2>
      <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-1 scrollbar-hide">
        {tracks.map((track, index) => (
          <motion.button
            key={track.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(index * 0.035, 0.25) }}
            onClick={() => onPlay(track, tracks)}
            className="group flex w-[236px] shrink-0 snap-start items-center gap-3 overflow-hidden rounded-md bg-card/80 pr-2 text-left transition-colors hover:bg-card"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-l-md">
              <img src={track.artwork || "/placeholder.svg"} alt="" className="h-full w-full object-cover" />
              <span className="absolute bottom-0 left-0 h-0.5 w-[58%] bg-primary" />
            </div>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-bold text-foreground">{track.title}</span>
              <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">{track.artist}</span>
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
              <Play className="h-4 w-4 fill-primary-foreground text-primary-foreground" />
            </span>
          </motion.button>
        ))}
      </div>
    </motion.section>
  );
}
