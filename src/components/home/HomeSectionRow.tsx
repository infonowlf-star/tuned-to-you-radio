import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { SectionDescriptor, SectionResult } from "@/services/homeFeedEngine";
import type { Track } from "@/data/mockData";
import { cached, peekCached } from "@/services/homeCache";
import { PastelMixCard, pickVariant } from "./PastelMixCard";
import { getAlbumTracks, getChart, searchTracks, transformTrack } from "@/services/deezer";
import { AlbumCard as UAlbumCard, SongCard, PlaylistCard, ArtistCard, CardSkeleton, SongListRow, SongListColumn, AlbumListRow, MusicVideoListItem, VideoListColumn, ListSkeleton, VideoSkeleton } from "./cards/UnifiedCards";
import { ThisIsCard } from "@/components/home/cards/ThisIsCard";
import { DiscoverWeeklyCard } from "@/components/home/cards/DiscoverWeeklyCard";

interface Props {
  section: SectionDescriptor;
  onPlay: (track: Track, source: Track[]) => void;
}

// Sections stay warm for 6 hours so navigating away and back never refetches.
const SECTION_TTL = 6 * 60 * 60 * 1000;

function countItems(res: SectionResult) {
  return (
    (res.songs?.length ?? 0) +
    (res.albums?.length ?? 0) +
    (res.playlists?.length ?? 0) +
    (res.artists?.length ?? 0) +
    (res.videos?.length ?? 0)
  );
}

export function HomeSectionRow({ section, onPlay }: Props) {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement | null>(null);
  const cacheKey = `section:${section.id}`;
  // Cached sections render instantly on every re-entry — no skeleton flash.
  const initial = peekCached<SectionResult>(cacheKey);
  const [data, setData] = useState<SectionResult | null>(initial);
  const [state, setState] = useState<"idle" | "loading" | "loaded" | "empty">(
    initial && countItems(initial) > 0 ? "loaded" : "idle",
  );

  useEffect(() => {
    if (!ref.current || state !== "idle") return;
    const el = ref.current;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        setState("loading");
        cached<SectionResult>(cacheKey, SECTION_TTL, () => section.load())
          .then(async (res) => {
            if (countItems(res) > 0) {
              setData(res);
              setState("loaded");
              return;
            }
            let fallback = await getChart(20).catch(() => []);
            if (!fallback.length) fallback = await searchTracks(section.title, 20).catch(() => []);
            const tracks = fallback.map((track: any) => ({
              id: `deezer-${track.id}`,
              title: track.title || track.title_short || "Unknown",
              artist: track.artist?.name || "Unknown",
              album: track.album?.title || "",
              artwork: track.album?.cover_big || track.album?.cover_medium || "/placeholder.svg",
              duration: track.duration || 0,
              preview: track.preview,
            }));
            setData(tracks.length ? { songs: tracks } : res);
            setState(tracks.length ? "loaded" : "empty");
          })
          .catch(async () => {
            const chart = await getChart(20).catch(() => []);
            const rows = chart.length ? chart : await searchTracks(section.title, 20).catch(() => []);
            const tracks = rows.map((track: any) => ({
              id: `deezer-${track.id}`,
              title: track.title || track.title_short || "Unknown",
              artist: track.artist?.name || "Unknown",
              album: track.album?.title || "",
              artwork: track.album?.cover_big || track.album?.cover_medium || "/placeholder.svg",
              duration: track.duration || 0,
              preview: track.preview,
            }));
            if (tracks.length) {
              setData({ songs: tracks });
              setState("loaded");
            } else {
              setState("empty");
            }
          });
      }
    }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [section, state, cacheKey]);


  const isArtistKind = section.kind === "artists";

  // A section that resolved with nothing relevant is dropped entirely instead
  // of padding itself with generic data.
  // Hook must run before any early return — returning first broke React's
  // hook order and crashed the page when rows loaded during fast scrolls.
  const items = (() => {
    if (!data) return null;
    // Radio, Top Picks, Featured and Made For You use the pastel 3-photo cards.
    const pastel = /(radio|featured|mix|inspired|made for you)/i.test(`${section.title} ${data.title || ""}`) && !/top picks/i.test(section.title);
    if (pastel && data.songs?.length && !data.albums?.length && !data.playlists?.length) {
      const songs = data.songs;
      const groups: Track[][] = [];
      for (let i = 0; i < Math.min(songs.length, 24); i += 3) groups.push(songs.slice(i, i + 3));
      const badge = /radio/i.test(section.title) ? "RADIO" : /featured/i.test(section.title) ? "FEATURED" : /inspired/i.test(section.title) ? "INSPIRED" : /genre/i.test(section.title) ? "RADIO" : "MIX";
      return groups.map((g, i) => {
        const names = [...new Set(g.map((t) => t.artist))];
        return (
          <PastelMixCard key={g[0].id} index={i} badge={badge} variant={/(made for you|daily mix)/i.test(section.title) ? "dailyMix" : "mix"} title={badge === "RADIO" ? `${names[0] || g[0].title} Radio` : badge === "INSPIRED" ? `Inspired by ${names[0] || g[0].title}` : badge === "MIX" ? (/made for you/i.test(section.title) ? `Daily Mix ${i + 1}` : `${names[0] || g[0].title} Mix`) : (names[0] || g[0].title)}
            images={g.map((t) => t.artwork || "/placeholder.svg")}
            sub={badge !== "FEATURED" ? `${names.slice(0, 3).join(", ")} and more` : names.length > 1 ? `With ${names.slice(1, 3).join(", ")} and more` : `${g[0].title} and more`}
            onClick={() => onPlay(g[0], songs.slice(i * 3).concat(songs.slice(0, i * 3)))} />
        );
      });
    }
    if (section.kind === "videos" && data.videos?.length) {
      const vids = data.videos.slice(0, 6);
      const asTrack = (x: typeof vids[number]): Track => ({
        id: `yt-${x.videoId}`, title: x.title, artist: x.artist, album: "",
        artwork: x.thumbnail, duration: x.duration || 0, youtubeId: x.videoId,
      } as Track);
      const source = vids.map(asTrack);
      const columns = [vids.slice(0, 3), vids.slice(3, 5), vids.slice(5, 6)].filter((column) => column.length);
      return columns.map((col, ci) => (
        <VideoListColumn key={`vcol-${ci}`}>
          {col.map((v) => (
            <MusicVideoListItem key={v.id} video={v} onClick={() => onPlay(asTrack(v), source)} />
          ))}
        </VideoListColumn>
      ));
    }

    // Collaborations, radio and "Inspired by" rows borrow the stacked
    // music-video listing layout instead of square cards.
    const listLike =
      (section.kind === "songlist" && !/(made for you|top picks|collaboration)/i.test(section.title)) ||
      /:(radio|inspired)$/.test(section.id) ||
      /(radio|inspired by)/i.test(section.title);
    if (listLike && data.songs?.length) {
      const inspiredBy = /:inspired$/.test(section.id) || /inspired by/i.test(section.title);
      const songs = data.songs.slice(0, inspiredBy ? 6 : 16);
      const columns: Track[][] = inspiredBy
        ? [songs.slice(0, 3), songs.slice(3, 5), songs.slice(5, 6)].filter((column) => column.length)
        : [];
      if (!inspiredBy) {
        for (let i = 0; i < songs.length; i += 4) columns.push(songs.slice(i, i + 4));
      }
      return columns.map((col, ci) => (
        <SongListColumn key={`col-${ci}`}>
          {col.map((t) => (
            <SongListRow key={t.id} track={t} onPlay={() => onPlay(t, songs)} />
          ))}
        </SongListColumn>
      ));
    }
    const mixed: React.ReactNode[] = [];
    const songs = data.songs?.slice(0, 20) || [];
    const albums = data.albums?.slice(0, 20) || [];
    const playlists = data.playlists?.slice(0, 20) || [];
    const artists = data.artists?.slice(0, 20) || [];
    const max = Math.max(songs.length, albums.length, playlists.length, artists.length);
    for (let i = 0; i < max && mixed.length < 20; i++) {
      if (songs[i]) {
        const track = songs[i];
        mixed.push(<SongCard key={`song-${track.id}`} track={track} onClick={() => onPlay(track, songs)} />);
      }
      if (albums[i]) {
        const album = albums[i];
        mixed.push(<PastelMixCard key={`album-${album.id}`} variant="topMix" index={i} badge="ALBUM" title={album.title} images={[album.cover || "/placeholder.svg"]} sub={`Album • ${album.artist}`} onClick={() => navigate(`/album/${String(album.id).replace("deezer-", "")}`)} onPlay={async () => { const rows = await getAlbumTracks(String(album.id).replace("deezer-", "")).catch(() => []); const tr = ((rows as any[]) || []).map((r) => ({ ...transformTrack(r), album: album.title, artwork: album.cover || transformTrack(r).artwork })) as Track[]; if (tr.length) onPlay(tr[0], tr); }} />);
      }
      if (playlists[i]) {
        const playlist = playlists[i];
        mixed.push(
          <PlaylistCard
            key={`playlist-${playlist.id}`}
            playlist={playlist}
            onClick={() => navigate(`/playlist/${String(playlist.id).replace("deezer-", "")}`)}
          />
        );
      }
      if (artists[i]) {
        const artist = artists[i];
        mixed.push(<ArtistCard key={`artist-${artist.id}`} artist={artist} onClick={() => navigate(`/artist/${encodeURIComponent(artist.name)}`)} />);
      }
    }
    if (mixed.length) return mixed;
    return null;
  })();

  const sectionSubtitle = section.subtitle || (
    section.kind === "artists" ? "Artists behind the music in your rotation."
      : section.kind === "albums" ? "Full projects and standout cuts picked for your taste."
        : section.kind === "videos" ? "Performances and new moments from the artists you follow."
          : /radio/i.test(section.title) ? "More of this sound, with familiar voices and fresh finds."
            : /made for you|daily mix/i.test(section.title) ? "Favorites, deep cuts, and new discoveries picked for you."
              : "Picked from the artists and sounds you keep coming back to."
  );
  const featuredArtistName = data?.songs?.[0]?.artist || data?.artists?.[0]?.name;
  const featuredArtistImage = data?.songs?.[0]?.artwork || data?.artists?.[0]?.picture;

  return (
    <section ref={ref} className="min-h-[180px] space-y-3">
      <div className="flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="truncate text-[22px] font-bold leading-tight tracking-tight text-foreground sm:text-[24px]">{data?.title || section.title}</h2>
          <p className="mt-1 line-clamp-2 text-[13px] font-medium leading-[18px] text-muted-foreground sm:text-[14px]">{sectionSubtitle}</p>
        </div>
      </div>
      <div className="-mx-4 overflow-x-auto overscroll-x-contain scroll-smooth px-4 pb-0.5 scrollbar-hide snap-x snap-mandatory lg:-mx-2 lg:px-2">
        <div className="flex items-start gap-4">
          {section.kind === "playlists" && featuredArtistName ? (
            <ThisIsCard
              artistName={featuredArtistName}
              artistImage={featuredArtistImage}
              onPlayTracks={(tracks) => {
                const first = tracks[0];
                if (first) onPlay(first, tracks);
              }}
            />
          ) : null}
          {/(made for you|fresh discoveries|new releases|weekly)/i.test(section.title) ? (
            <DiscoverWeeklyCard
              title={/made for you/i.test(section.title) ? "Made For You" : "Release Radar"}
              subtitle={/made for you/i.test(section.title) ? "A personal mix from your selected artists and genres." : "Catch recent singles and albums from artists in your rotation."}
              onPlay={async () => {
                if (data?.songs?.length) {
                  onPlay(data.songs[0], data.songs);
                  return;
                }
                const album = data?.albums?.[0];
                if (!album) return;
                const rows = await getAlbumTracks(String(album.id).replace("deezer-", "")).catch(() => []);
                const tracks = (rows as any[]).map((row) => {
                  const track = transformTrack(row);
                  return { ...track, album: album.title, artwork: album.cover || track.artwork } as Track;
                });
                const first = tracks[0];
                if (first) onPlay(first, tracks);
              }}
            />
          ) : null}
          {state === "empty" ? (
            <p className="flex h-[140px] w-full items-center px-1 text-[13px] font-medium text-muted-foreground">
              Deezer recommendations are temporarily unavailable.
            </p>
          ) : items ?? Array.from({ length: section.kind === "videos" ? 3 : section.kind === "songlist" ? 2 : 6 }).map((_, i) =>
            section.kind === "videos" ? <VideoSkeleton key={i} />
              : section.kind === "songlist" ? <ListSkeleton key={i} />
              : <CardSkeleton key={i} round={isArtistKind} />)}
          {items && section.kind !== "videos" && section.kind !== "songlist" && Array.from({ length: Math.max(0, 6 - (data?.songs?.length || data?.albums?.length || data?.playlists?.length || data?.artists?.length || 0)) }).map((_, i) => (
            <CardSkeleton key={`placeholder-${i}`} round={isArtistKind} />
          ))}
        </div>
      </div>
    </section>
  );
}

