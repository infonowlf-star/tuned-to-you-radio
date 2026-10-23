import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Home as HomeIcon, Loader2, Play, Volume2, VolumeX } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";
import { useOnboardingPrefs } from "@/hooks/useOnboardingPrefs";
import type { Track } from "@/data/mockData";

const PIPED = [
  "https://api.piped.private.coffee",
  "https://pipedapi.adminforge.de",
  "https://pipedapi.drgns.space",
  "https://pipedapi.kavin.rocks",
];

interface Clip { id: string; title: string; artist: string; thumb: string; duration: number }

async function pipedSearch(q: string): Promise<Clip[]> {
  for (const base of PIPED) {
    try {
      const r = await fetch(`${base}/search?q=${encodeURIComponent(q)}&filter=music_videos`, { signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const j = await r.json();
      return (j.items || [])
        .filter((x: any) => typeof x.url === "string" && x.url.includes("v="))
        .slice(0, 6)
        .map((x: any) => ({
          id: x.url.split("v=")[1].split("&")[0],
          title: x.title,
          artist: (x.uploaderName || "").replace(/ - Topic$|VEVO$/i, ""),
          thumb: x.thumbnail,
          duration: x.duration || 0,
        }));
    } catch { /* next instance */ }
  }
  return [];
}

export default function Snippets() {
  const navigate = useNavigate();
  const { playTrack, isPlaying, togglePlay } = usePlayer();
  const { prefs } = useOnboardingPrefs();
  const [clips, setClips] = useState<Clip[] | null>(null);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isPlaying) togglePlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const artists = ((prefs?.artists as string[] | undefined) || []).slice(0, 6);
    const queries = artists.length ? artists.map((a) => `${a} official music video`) : ["top hits official music video", "new music video 2026"];
    Promise.all(queries.map(pipedSearch)).then((res) => {
      const seen = new Set<string>();
      const flat: Clip[] = [];
      const max = Math.max(...res.map((r) => r.length), 0);
      for (let i = 0; i < max; i++) for (const r of res) if (r[i] && !seen.has(r[i].id)) { seen.add(r[i].id); flat.push(r[i]); }
      setClips(flat);
    });
  }, [prefs]);

  const onScroll = () => {
    const el = scroller.current;
    if (el) setActive(Math.round(el.scrollTop / el.clientHeight));
  };

  const playFull = (c: Clip) => {
    const t = { id: `yt-${c.id}`, title: c.title, artist: c.artist, album: "", artwork: c.thumb, duration: c.duration, youtubeId: c.id } as Track;
    playTrack(t, [t]);
    navigate("/now-playing");
  };

  return (
    <div className="fixed inset-0 z-[55] bg-background">
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full bg-background/50 text-foreground backdrop-blur-md">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => navigate("/home")} aria-label="Return to home" className="flex h-9 items-center gap-1.5 rounded-full bg-background/50 px-3 text-xs font-semibold text-foreground backdrop-blur-md">
            <HomeIcon className="h-4 w-4" /> Home
          </button>
        </div>
        <h1 className="text-sm font-extrabold text-foreground">Snippets</h1>
        <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="flex h-10 w-10 items-center justify-center rounded-full bg-background/50 text-foreground backdrop-blur-md">
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </header>

      {!clips && <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>}
      {clips && clips.length === 0 && <p className="flex h-full items-center justify-center text-sm text-muted-foreground">No clips right now — try again soon.</p>}

      <div ref={scroller} onScroll={onScroll} className="h-full snap-y snap-mandatory overflow-y-auto">
        {clips?.map((c, i) => {
          const start = c.duration > 90 ? Math.floor(c.duration * 0.35) : 0;
          return (
            <section key={c.id} className="relative flex h-full snap-start items-center justify-center overflow-hidden">
              <img src={c.thumb} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-2xl" />
              {Math.abs(i - active) === 0 ? (
                <iframe
                  key={`${c.id}-${muted}`}
                  title={c.title}
                  className="relative z-10 aspect-video w-full max-w-3xl"
                  src={`https://www.youtube-nocookie.com/embed/${c.id}?autoplay=1&mute=${muted ? 1 : 0}&controls=0&start=${start}&end=${start + 30}&loop=1&playlist=${c.id}&playsinline=1&modestbranding=1&rel=0`}
                  allow="autoplay; encrypted-media"
                />
              ) : (
                <img src={c.thumb} alt="" className="relative z-10 aspect-video w-full max-w-3xl object-cover" />
              )}
              <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background via-background/70 to-transparent px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-16">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">30s clip</p>
                <p className="line-clamp-2 text-sm font-bold text-foreground">{c.title}</p>
                <p className="truncate text-xs text-muted-foreground">{c.artist}</p>
                <button onClick={() => playFull(c)} className="mt-3 flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition-transform active:scale-95">
                  <Play className="h-3.5 w-3.5" fill="currentColor" /> Play full song
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
