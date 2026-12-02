import { useEffect, useState } from "react";
import { MoreVertical } from "lucide-react";
import type { Track } from "@/data/mockData";
import { getTopSignalArtists } from "@/services/tasteEvents";
import { getListeningHistory } from "@/hooks/useListeningHistory";
import { resolveArtistId, getArtistTopTracks, getChart, searchTracks, transformTrack } from "@/services/deezer";

/** "Start listening" — swipeable columns of 3, 2 and 1 song rows. */
export function StartListening({ onPlay }: { onPlay: (t: Track, source: Track[]) => void }) {
  const [songs, setSongs] = useState<Track[]>([]);

  useEffect(() => {
    let off = false;
    (async () => {
      let onboarding: any = {};
      try { onboarding = JSON.parse(localStorage.getItem("onboarding") || "{}"); } catch {}
      const onboardingArtists = (onboarding.artists || []).map((artist: any) => typeof artist === "string" ? artist : artist?.name).filter(Boolean);
      const onboardingGenres = [...(onboarding.genres || []), ...(onboarding.subgenres || [])]
        .map((genre: any) => typeof genre === "string" ? genre : genre?.name)
        .filter(Boolean);
      const artists = Array.from(new Set([
        ...onboardingArtists,
        ...getTopSignalArtists(4),
        ...getListeningHistory().map((track) => track.artist),
      ])).filter(Boolean).slice(0, 6);
      let out: Track[] = [];
      for (const name of artists) {
        if (out.length >= 9) break;
        const id = await resolveArtistId(name).catch(() => null);
        if (!id) continue;
        const rows = await getArtistTopTracks(id, 4).catch(() => []);
        out.push(...((rows as any[]) || []).slice(0, 3).map(transformTrack) as Track[]);
      }
      const seen = new Set<string>();
      out = out.filter((t) => { const k = `${t.title}|${t.artist}`.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
      if (out.length < 6) {
        const seedQueries = [...onboardingGenres.slice(0, 3).map((genre) => `${genre} hits`), "popular top hits"];
        for (const query of seedQueries) {
          if (out.length >= 6) break;
          const rows = await searchTracks(query, 8).catch(() => []);
          out.push(...rows.slice(0, 4).map(transformTrack) as Track[]);
        }
      }
      if (out.length < 3) {
        const chart = await getChart(20).catch(() => []);
        out.push(...(chart as any[]).slice(0, 6).map(transformTrack) as Track[]);
      }
      const finalSeen = new Set<string>();
      out = out.filter((t) => { const k = `${t.title}|${t.artist}`.toLowerCase(); if (finalSeen.has(k)) return false; finalSeen.add(k); return true; });
      if (!off) setSongs(out.slice(0, 6));
    })();
    return () => { off = true; };
  }, []);

  if (songs.length === 0) {
    return (
      <section className="min-h-[150px] space-y-2">
        <div>
          <p className="text-[13px] text-muted-foreground">Jump into a session based on your tastes</p>
          <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">Start listening</h2>
        </div>
        <div className="flex h-20 items-center text-[13px] font-medium text-muted-foreground">Popular tracks are loading.</div>
      </section>
    );
  }
  const columns = [songs.slice(0, 3), songs.slice(3, 5), songs.slice(5, 6)].filter((c) => c.length);

  return (
    <section className="space-y-2">
      <div>
        <p className="text-[13px] text-muted-foreground">Jump into a session based on your tastes</p>
        <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">Start listening</h2>
      </div>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
        {columns.map((col, ci) => (
          <div key={ci} className="w-[86%] shrink-0 snap-start space-y-2">
            {col.map((t) => (
              <div key={t.id} className="flex items-center gap-3">
                <button onClick={() => onPlay(t, songs)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <img src={t.artwork || "/placeholder.svg"} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-[4px] object-cover" />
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
