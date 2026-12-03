import { useEffect, useState } from "react";
import { MoreVertical } from "lucide-react";
import type { Track } from "@/data/mockData";
import { getTopSignalArtists } from "@/services/tasteEvents";
import { getListeningHistory } from "@/hooks/useListeningHistory";
import { resolveArtistId, getArtistTopTracks, getArtistRadio, getArtistRelated, getChart, searchTracks, transformTrack } from "@/services/deezer";

/** "Start listening" — swipeable columns of 3, 2 and 1 song rows. */
export function StartListening({ onPlay, artists: preferredArtists = [], genres: preferredGenres = [] }: {
  onPlay: (t: Track, source: Track[]) => void;
  artists?: string[];
  genres?: string[];
}) {
  const [songs, setSongs] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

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
        ...preferredArtists,
        ...onboardingArtists,
        ...getTopSignalArtists(4),
        ...getListeningHistory().map((track) => track.artist),
      ])).filter(Boolean).slice(0, 6);
      const genres = Array.from(new Set([...preferredGenres, ...onboardingGenres])).filter(Boolean).slice(0, 4);
      const artistIds = (await Promise.all(artists.slice(0, 4).map((name) => resolveArtistId(name).catch(() => null))))
        .filter(Boolean) as number[];
      const [radios, related, artistTops, genreRows] = await Promise.all([
        Promise.all(artistIds.slice(0, 3).map((id) => getArtistRadio(id, 8).catch(() => []))),
        Promise.all(artistIds.slice(0, 3).map((id) => getArtistRelated(id, 5).catch(() => []))),
        Promise.all(artistIds.slice(0, 2).map((id) => getArtistTopTracks(id, 6).catch(() => []))),
        Promise.all(genres.slice(0, 3).map((genre) => searchTracks(`${genre} popular songs`, 8).catch(() => []))),
      ]);
      const relatedIds = related.flat().map((artist: any) => artist?.id).filter(Boolean).slice(0, 6);
      const relatedTops = await Promise.all(relatedIds.map((id) => getArtistTopTracks(id, 4).catch(() => [])));
      const lists = [...radios, ...relatedTops, ...artistTops, ...genreRows];
      const candidates: Track[] = [];
      for (let index = 0; index < 12 && candidates.length < 18; index++) {
        for (const list of lists) {
          if (list[index]) candidates.push(transformTrack(list[index]) as Track);
        }
      }
      let out = uniqueTracks(candidates).slice(0, 6);
      if (out.length < 6) {
        const chart = await getChart(20).catch(() => []);
        out = uniqueTracks([...out, ...(chart as any[]).map((track) => transformTrack(track) as Track)]).slice(0, 6);
      }
      if (!off) {
        setSongs(out);
        setLoading(false);
      }
    })();
    return () => { off = true; };
  }, [preferredArtists, preferredGenres]);

  function uniqueTracks(tracks: Track[]) {
    const seen = new Set<string>();
    return tracks.filter((track) => {
      const key = `${track.artist}|${track.title}`.toLowerCase();
      if (!track.title || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  if (songs.length === 0) {
    return (
      <section className="min-h-[150px] space-y-2">
        <div>
          <p className="text-[13px] text-muted-foreground">Jump into a session based on your tastes</p>
          <h2 className="text-[22px] font-bold leading-tight tracking-tight text-foreground">Start listening</h2>
        </div>
        <div className="flex h-20 items-center text-[13px] font-medium text-muted-foreground">{loading ? "Finding tracks from your artists and genres…" : "No Deezer tracks are available right now."}</div>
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
