import { useEffect, useState } from "react";
import { Play, Pause, Heart, Video, Loader2, SkipForward, SkipBack } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { usePlayer } from "@/context/PlayerContext";
import { useNavigate } from "react-router-dom";
import { getCachedYouTubeId } from "@/components/player/GlobalAudioPlayer";
import { TrackArtwork } from "@/components/media/TrackArtwork";
import { getLikedSongs, toggleLikedSong } from "@/pages/Library";

export function MiniPlayer() {
  const { currentTrack, currentVideo, isPlaying, togglePlay, progress, isVideoMode, seek, next, previous } = usePlayer();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);

  useEffect(() => {
    const check = () => setLiked(!!currentTrack && getLikedSongs().some((s) => s.title === currentTrack.title && s.artist === currentTrack.artist));
    check();
    window.addEventListener("liked-updated", check);
    return () => window.removeEventListener("liked-updated", check);
  }, [currentTrack]);

  const displayItem = isVideoMode ? currentVideo : currentTrack;
  if (!displayItem) return null;

  const artwork = isVideoMode ? currentVideo?.thumbnail || "" : currentTrack?.artwork || "";
  const title = isVideoMode ? currentVideo?.title || "" : currentTrack?.title || "";
  const subtitle = isVideoMode ? currentVideo?.artist || "" : currentTrack?.artist || "";
  const isResolving = !isVideoMode && currentTrack && !currentTrack.youtubeId && !getCachedYouTubeId(currentTrack.title, currentTrack.artist);

  const handleSeek = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };

  return (
    <AnimatePresence>
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
        className="fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom))] left-0 right-0 z-40 px-2 pb-1">
        <div onClick={() => navigate(isVideoMode ? "/video-player" : "/now-playing")}
          className="relative mx-auto flex h-14 max-w-xl cursor-pointer items-center gap-2.5 overflow-hidden rounded-lg bg-popover px-2 shadow-elevated">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rn-art shadow-card">
            {currentTrack && !isVideoMode ? <TrackArtwork track={currentTrack} alt={title} className="h-full w-full" loading="eager" /> : <img src={artwork} alt={title} className="h-full w-full object-cover" />}
            {isVideoMode && <div className="absolute inset-0 flex items-center justify-center bg-background/40"><Video className="h-3 w-3 text-foreground" /></div>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-foreground">{title}</p>
            <p className="truncate text-[11px] text-muted-foreground">{isResolving ? "Loading…" : subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {currentTrack && !isVideoMode && (
              <motion.button whileTap={{ scale: 0.8 }} aria-label="Like" onClick={() => setLiked(toggleLikedSong(currentTrack))}
                className="flex h-9 w-9 items-center justify-center">
                <Heart className={`h-5 w-5 ${liked ? "text-primary" : "text-foreground"}`} fill={liked ? "currentColor" : "none"} />
              </motion.button>
            )}
            <motion.button whileTap={{ scale: 0.8 }} onClick={previous} aria-label="Previous" className="flex h-9 w-8 items-center justify-center text-foreground">
              <SkipBack className="h-4 w-4" fill="currentColor" />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"}
              className="flex h-9 w-9 items-center justify-center text-foreground">
              {isResolving ? <Loader2 className="h-5 w-5 animate-spin" /> : isPlaying ? <Pause className="h-6 w-6" fill="currentColor" /> : <Play className="h-6 w-6" fill="currentColor" />}
            </motion.button>
            <motion.button whileTap={{ scale: 0.8 }} onClick={next} aria-label="Next" className="flex h-9 w-8 items-center justify-center text-foreground">
              <SkipForward className="h-4 w-4" fill="currentColor" />
            </motion.button>
          </div>
          <div className="absolute inset-x-2 bottom-0 h-3 flex items-end" onPointerDown={handleSeek} onClick={(e) => e.stopPropagation()} role="slider" aria-label="Seek"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
            <div className="h-[2px] w-full rounded-full bg-foreground/20">
              <div className="h-full rounded-full bg-foreground" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
