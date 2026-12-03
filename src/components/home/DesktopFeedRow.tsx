import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import type { Track } from "@/data/mockData";
import type { SectionDescriptor, SectionResult } from "@/services/homeFeedEngine";
import { cached, peekCached } from "@/services/homeCache";
import { PastelMixCard } from "./PastelMixCard";
import { SongCard, PlaylistCard } from "./cards/UnifiedCards";
import { getAlbumTracks, transformTrack } from "@/services/deezer";

const TTL = 6 * 60 * 60 * 1000;
const count = (r: SectionResult) =>
  (r.songs?.length ?? 0) + (r.albums?.length ?? 0) + (r.playlists?.length ?? 0) + (r.artists?.length ?? 0) + (r.videos?.length ?? 0);

function Card({ img, round, title, sub, onClick }: { img?: string; round?: boolean; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group w-[180px] shrink-0 rounded-md p-3 text-left transition-colors hover:bg-muted/60">
      <div className="relative mb-3 aspect-square w-full">
        <img src={img || "/placeholder.svg"} alt="" loading="lazy" className={`h-full w-full object-cover shadow-lg ${round ? "rounded-full" : "rounded-md"}`} />
        <span className="absolute bottom-2 right-2 flex h-12 w-12 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
        </span>
      </div>
      <p className="line-clamp-2 text-[15px] font-medium text-foreground">{title}</p>
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{sub}</p>
    </button>
  );
}

function Skel({ round }: { round?: boolean }) {
  return (
    <div className="w-[180px] shrink-0 p-3">
      <div className={`mb-3 aspect-square w-full animate-pulse bg-muted ${round ? "rounded-full" : "rounded-md"}`} />
      <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
    </div>
  );
}

/** One personalized feed section rendered with the Spotify desktop card design. */
export function DesktopFeedRow({ section, onPlay }: { section: SectionDescriptor; onPlay: (t: Track, list: Track[]) => void }) {
  const navigate = useNavigate();
  const ref = useRef<HTMLElement | null>(null);
  const key = `section:${section.id}`;
  const initial = peekCached<SectionResult>(key);
  const [data, setData] = useState<SectionResult | null>(initial);
  const [state, setState] = useState<"idle" | "loading" | "done" | "empty">(initial ? (count(initial) ? "done" : "empty") : "idle");

  useEffect(() => {
    if (!ref.current || state !== "idle") return;
    const io = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      io.disconnect();
      setState("loading");
      cached<SectionResult>(key, TTL, () => section.load())
        .then((r) => { setData(r); setState(count(r) ? "done" : "empty"); })
        .catch(() => setState("empty"));
    }, { rootMargin: "500px 0px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [section, state, key]);

  const round = section.kind === "artists";

  let items: React.ReactNode = null;
  if (data) {
    const vids = (data.videos || []).map((v) => ({ id: `yt-${v.videoId}`, title: v.title, artist: v.artist, album: "", artwork: v.thumbnail, duration: v.duration || 0, youtubeId: v.videoId } as Track));
    const songs = data.songs?.length ? data.songs : vids;
    const mix = /(radio|featured|mix|inspired|made for you)/i.test(`${section.title} ${data.title || ""}`) && !/top picks/i.test(section.title);
    if (songs.length && mix) {
      const groups: Track[][] = [];
      for (let i = 0; i < Math.min(songs.length, 24); i += 3) groups.push(songs.slice(i, i + 3));
      const badge = /radio/i.test(section.title) ? "RADIO" : /featured/i.test(section.title) ? "FEATURED" : /inspired/i.test(section.title) ? "INSPIRED" : "MIX";
      items = groups.map((g, i) => {
        const names = [...new Set(g.map((t) => t.artist))];
        return <PastelMixCard key={g[0].id} index={i} badge={badge} variant="mix" title={badge === "RADIO" ? `${names[0] || g[0].title} Radio` : badge === "INSPIRED" ? `Inspired by ${names[0] || g[0].title}` : badge === "MIX" ? (/made for you/i.test(section.title) ? `Daily Mix ${i + 1}` : `${names[0] || g[0].title} Mix`) : (names[0] || g[0].title)}
          images={g.map((t) => t.artwork || "/placeholder.svg")}
          sub={badge !== "FEATURED" ? `${names.slice(0, 3).join(", ")} and more` : names.length > 1 ? `With ${names.slice(1, 3).join(", ")} and more` : `${g[0].title} and more`}
          onClick={() => onPlay(g[0], songs.slice(i * 3).concat(songs.slice(0, i * 3)))} />;
      });
    }
    else if (songs.length) items = songs.slice(0, 20).map((t, i) => <SongCard key={t.id} track={t} onClick={() => onPlay(t, songs)} />);
    else if (data.albums?.length) items = data.albums.slice(0, 20).map((a, i) => <PastelMixCard key={a.id} variant="topMix" index={i} badge="ALBUM" title={a.title} images={[a.cover || "/placeholder.svg"]} sub={`Album • ${a.artist}`} onClick={() => navigate(`/album/${String(a.id).replace("deezer-", "")}`)} onPlay={async () => { const rows = await getAlbumTracks(String(a.id).replace("deezer-", "")).catch(() => []); const tr = ((rows as any[]) || []).map((r) => ({ ...transformTrack(r), album: a.title, artwork: a.cover || transformTrack(r).artwork })) as Track[]; if (tr.length) onPlay(tr[0], tr); }} />);
    else if (data.playlists?.length) items = data.playlists.slice(0, 20).map((p) => (
      <PlaylistCard
        key={p.id}
        playlist={p}
        onClick={() => navigate(`/playlist/${String(p.id).replace("deezer-", "")}`)}
      />
    ));
    else if (data.artists?.length) items = data.artists.slice(0, 20).map((a) => <Card key={a.id} round img={a.picture} title={a.name} sub="Artist" onClick={() => navigate(`/artist/${encodeURIComponent(a.name)}`)} />);
  }

  return (
    <section ref={ref} className="mb-10 min-h-[240px]">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-foreground hover:underline">{data?.title || section.title}</h2>
        <span className="text-sm font-bold text-muted-foreground hover:underline">Show all</span>
      </div>
      <div className="no-scrollbar -mx-3 flex min-h-[180px] overflow-x-auto">
        {state === "empty" ? (
          <p className="flex h-[180px] items-center px-3 text-sm font-medium text-muted-foreground">
            No items available right now.
          </p>
        ) : items ?? Array.from({ length: 6 }).map((_, i) => <Skel key={i} round={round} />)}
      </div>
    </section>
  );
}
