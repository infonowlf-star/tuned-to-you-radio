import { useEffect, useState } from "react";
import { MoreVertical } from "lucide-react";
import type { Track } from "@/data/mockData";
import { useListeningHistory } from "@/hooks/useListeningHistory";
import { getTopSignalArtists } from "@/services/tasteEvents";
import { resolveArtistId, getArtistTopTracks, getChart, transformTrack } from "@/services/deezer";

export function JumpBackIn({ onPlay }: { onPlay: (track: Track, source: Track[]) => void }) {
  const { history } = useListeningHistory();
  const [songs, setSongs] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let off = false;
    (async () => {
      // 1. Prioritize unique recently played tracks from device history
      const uniqueHistory = history
        .filter((track, index, all) => track?.id && all.findIndex((item) => item.id === track.id) === index)
        .slice(0, 6);

      if (uniqueHistory.length >= 6) {
        if (!off) {
          setSongs(uniqueHistory);
          setLoading(false);
        }
        return;
      }

      // 2. Fallback to onboarding preferences or top charts if history is sparse (< 6 tracks)
      let onboarding: any = {};
      try { onboarding = JSON.parse(localStorage.getItem("onboarding") || "{}"); } catch {}
      const onboardingArtists = (onboarding.artists || [])
        .map((a: any) => (typeof a === "string" ? a : a?.name))
        .filter(Boolean);

      const artists = Array.from(new Set([
        ...uniqueHistory.map((t) => t.artist),
        ...onboardingArtists,
        ...getTopSignalArtists(4),
      ])).filter(Boolean).slice(0, 4);

      let fallbackTracks: Track[] = [...uniqueHistory];
      if (artists.length) {
        const artistIds = (await Promise.all(artists.slice(0, 3).map((name) => resolveArtistId(name).catch(() => null))))
          .filter(Boolean) as number[];
        const tops = await Promise.all(artistIds.map((id) => getArtistTopTracks(id, 4).catch(() => [])));
        for (const list of tops) {
          for (const item of list) {
            const tr = transformTrack(item) as Track;
            if (!fallbackTracks.some((t) => t.id === tr.id || (t.title === tr.title && t.artist === tr.artist))) {
              fallbackTracks.push(tr);
            }
          }
        }
      }

      if (fallbackTracks.length < 6) {
        const chart = await getChart(15).catch(() => []);
        for (const item of chart as any[]) {
          const tr = transformTrack(item) as Track;
          if (!fallbackTracks.some((t) => t.id === tr.id)) {
            fallbackTracks.push(tr);
          }
        }
      }

      if (!off) {
        setSongs(fallbackTracks.slice(0, 6));
        setLoading(false);
      }
    })();
    return () => { off = true; };
  }, [history]);

  // Loading skeleton matching Start Listening column dimensions
  if (loading && songs.length === 0) {
    return (
      <section className="space-y-2">
        <div>
          <p className="text-[13px] text-muted-foreground">Pick up right where you left off</p>
          <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">Jump back in</h2>
        </div>
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
          <div className="w-[86%] shrink-0 space-y-2 sm:w-[320px]">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex animate-pulse items-center gap-3">
                <div className="h-12 w-12 shrink-0 rounded-[4px] bg-neutral-900/80" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-neutral-900/80" />
                  <div className="h-3 w-1/2 rounded bg-neutral-900/80" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (songs.length === 0) return null;

  // 3-2-1 column layout matching Start Listening
  const columns = [songs.slice(0, 3), songs.slice(3, 5), songs.slice(5, 6)].filter((col) => col.length);

  return (
    <section className="space-y-2">
      <div>
        <p className="text-[13px] text-muted-foreground">Pick up right where you left off</p>
        <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">Jump back in</h2>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
        {columns.map((col, ci) => (
          <div key={ci} className="w-[86%] shrink-0 snap-start space-y-2 sm:w-[320px]">
            {col.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <button onClick={() => onPlay(t, songs)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <img
                    src={t.artwork || "/placeholder.svg"}
                    alt=""
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-[4px] object-cover"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-foreground">{t.title}</span>
                    <span className="flex items-center gap-1.5 truncate text-[12px] text-muted-foreground">
                      <span className="rounded-sm bg-muted-foreground/70 px-1 text-[9px] font-bold leading-[14px] text-background">E</span>
                      {t.artist}
                    </span>
                  </span>
                </button>
                <MoreVertical className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}