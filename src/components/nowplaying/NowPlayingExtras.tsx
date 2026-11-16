import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "@/context/PlayerContext";
import { fetchLyrics } from "@/services/lyricsLookup";
import { parseSyncedLyrics } from "@/components/nowplaying/LyricsStream";
import { searchArtist, getArtistAlbums, transformAlbum } from "@/services/deezer";
import { getLikedArtists, toggleLikedArtist } from "@/pages/Library";
import { toTitleCase } from "@/utils/toTitleCase";
import { lyricsColor } from "@/utils/dominantColor";

/** Phone Now Playing, below the controls: lyrics snippet, artist, up next, albums. */
export function NowPlayingExtras({ currentTime }: { currentTime: number }) {
  const navigate = useNavigate();
  const { currentTrack, queue, playCollection } = usePlayer();
  const title = currentTrack?.title || "", artist = currentTrack?.artist || "";
  const main = artist.split(/,|&| feat\.? | ft\.? | x /i)[0].trim();

  const { data: lyr } = useQuery({ queryKey: ["lyrics", title, artist], queryFn: () => fetchLyrics(title, artist), enabled: !!title, staleTime: 30 * 60 * 1000 });
  const lines = useMemo(() => {
    if (lyr?.syncedLyrics) return parseSyncedLyrics(lyr.syncedLyrics);
    return (lyr?.lyrics || "").split("\n").filter((l) => l.trim()).map((text, i) => ({ time: -1 - i, text }));
  }, [lyr]);
  let active = 0;
  lines.forEach((l, i) => { if (l.time >= 0 && l.time <= currentTime) active = i; });
  const snippet = lines.slice(Math.max(0, active), Math.max(0, active) + 4);

  const { data: info } = useQuery({ queryKey: ["about-artist", main], queryFn: async () => (await searchArtist(main, 1).catch(() => []))[0] || null, enabled: !!main, staleTime: 60 * 60 * 1000 });
  const { data: albums = [] } = useQuery({
    queryKey: ["np-artist-albums", info?.id], enabled: !!info?.id, staleTime: 60 * 60 * 1000,
    queryFn: async () => ((await getArtistAlbums(info.id, 12).catch(() => [])) as any[]).map(transformAlbum),
  });
  const [following, setFollowing] = useState(() => getLikedArtists().some((a) => a.name === main));

  const idx = currentTrack ? queue.findIndex((t) => t.id === currentTrack.id) : -1;
  const upNext = queue.slice(idx + 1, idx + 7);
  if (!currentTrack) return null;
  const pic = info?.picture_xl || info?.picture_big;

  return (
    <div className="relative z-10 space-y-5 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-2 lg:hidden">
      {snippet.length > 0 && (
        <button onClick={() => navigate("/lyrics")} className="block w-full rounded-xl p-4 text-left" style={{ background: lyricsColor(currentTrack.id) }}>
          <p className="mb-2 text-[13px] font-bold text-foreground">Lyrics preview</p>
          {snippet.map((l, i) => (
            <p key={i} className={`text-[20px] font-bold leading-snug ${i === 0 && l.time >= 0 ? "text-foreground" : "text-foreground/55"}`}>{l.text}</p>
          ))}
          <span className="mt-3 inline-block rounded-full bg-foreground px-3 py-1 text-[12px] font-bold text-background">Show lyrics</span>
        </button>
      )}

      <div className="overflow-hidden rounded-xl bg-secondary">
        <button onClick={() => navigate(`/artist/${encodeURIComponent(main)}`)} className="relative block aspect-[4/3] w-full">
          {pic ? <img src={pic} alt={main} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-muted" />}
          <span className="absolute left-3 top-3 text-[13px] font-bold text-foreground [text-shadow:0_1px_8px_hsl(0_0%_0%/0.7)]">About the artist</span>
        </button>
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold text-foreground">{info?.name || main}</p>
            {Number(info?.nb_fan || 0) > 0 && <p className="text-[12px] text-muted-foreground">{Number(info.nb_fan).toLocaleString()} fans</p>}
          </div>
          <button onClick={() => { toggleLikedArtist({ name: main, avatar: info?.picture_medium || "" }); setFollowing((f) => !f); }}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-[13px] font-bold ${following ? "border-foreground/30 text-foreground" : "border-foreground text-foreground"}`}>
            {following ? "Following" : "Follow"}
          </button>
        </div>
      </div>

      {upNext.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <div><p className="text-[12px] text-muted-foreground">Playing from</p><p className="text-[14px] font-bold text-foreground">Your Queue</p></div>
            <button onClick={() => navigate("/queue")} className="rounded-full bg-foreground/10 px-3 py-1.5 text-[12px] font-bold text-foreground">Open queue</button>
          </div>
          {upNext.map((t) => (
            <button key={t.id} onClick={() => playCollection(queue, queue.indexOf(t))} className="flex w-full items-center gap-3 py-1.5 text-left">
              <img src={t.artwork || "/placeholder.svg"} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] text-foreground">{toTitleCase(t.title)}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{toTitleCase(t.artist)}</span>
              </span>
            </button>
          ))}
        </section>
      )}

      {albums.length > 0 && (
        <section>
          <h3 className="mb-2 text-[16px] font-bold text-foreground">More by {info?.name || main}</h3>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
            {albums.map((a) => (
              <button key={a.id} onClick={() => navigate(`/album/${a.id}`)} className="w-[130px] shrink-0 text-left">
                <img src={a.cover || "/placeholder.svg"} alt="" loading="lazy" className="aspect-square w-full rounded-md object-cover" />
                <p className="mt-1.5 truncate text-[13px] font-semibold text-foreground">{a.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">Album{a.releaseDate ? ` • ${String(a.releaseDate).slice(0, 4)}` : ""}</p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
