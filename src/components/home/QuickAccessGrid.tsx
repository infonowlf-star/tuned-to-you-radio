import { useCallback, useEffect, useState } from "react";
import { Play, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "@/context/PlayerContext";
import { useListeningHistory } from "@/hooks/useListeningHistory";
import { getChart, transformTrack, resolveArtistId, getArtistTopTracks, getAlbumTracks } from "@/services/deezer";
import { getLikedSongs, getLikedAlbums, getLikedArtists } from "@/pages/Library";
import { getUserPlaylists, getPlaylistTracks, type PlaylistRow } from "@/services/playlistService";
import { toTitleCase } from "@/utils/toTitleCase";
import type { Track } from "@/data/mockData";
import { Button } from "@/components/ui/button";

const SLOTS = 8;

type QuickItem = {
  key: string;
  title: string;
  sub: string;
  artwork: string;
  heart?: boolean;
  onOpen: () => void;
  onPlay: () => void;
};

function playlistRowToTrack(row: any): Track {
  return {
    id: row.id,
    title: toTitleCase(row.track_title),
    artist: toTitleCase(row.track_artist),
    album: toTitleCase(row.track_album || ""),
    artwork: row.track_artwork || "",
    duration: row.track_duration || 0,
    preview: row.track_preview || undefined,
  };
}

/**
 * Home quick access — eight cards (2 across, 4 down on phone; 4 across, 2 down
 * on desktop) built from what the listener actually saved: liked songs,
 * playlists, albums and artists, topped up with recent plays and chart hits.
 */
export function QuickAccessGrid() {
  const navigate = useNavigate();
  const { playCollection } = usePlayer();
  const { history } = useListeningHistory();

  const [playlists, setPlaylists] = useState<PlaylistRow[]>([]);
  const [liked, setLiked] = useState<Track[]>([]);
  const [albums, setAlbums] = useState(() => getLikedAlbums());
  const [artists, setArtists] = useState(() => getLikedArtists());
  const [filler, setFiller] = useState<Track[]>([]);

  useEffect(() => {
    const sync = () => {
      setLiked(getLikedSongs());
      setAlbums(getLikedAlbums());
      setArtists(getLikedArtists());
    };
    const syncPlaylists = () => {
      getUserPlaylists().then(setPlaylists).catch(() => undefined);
    };
    sync();
    syncPlaylists();
    window.addEventListener("liked-updated", sync);
    window.addEventListener("playlists-updated", syncPlaylists);
    return () => {
      window.removeEventListener("liked-updated", sync);
      window.removeEventListener("playlists-updated", syncPlaylists);
    };
  }, []);

  const playPlaylist = useCallback(async (id: string) => {
    const rows = await getPlaylistTracks(id).catch(() => []);
    const tracks = (rows || []).map(playlistRowToTrack);
    if (tracks.length) playCollection(tracks);
  }, [playCollection]);

  const playAlbum = useCallback(async (id: string) => {
    const rows = await getAlbumTracks(id).catch(() => []);
    const tracks = ((rows as any[]) || []).map(transformTrack) as Track[];
    if (tracks.length) playCollection(tracks);
  }, [playCollection]);

  const playArtist = useCallback(async (name: string) => {
    const artistId = await resolveArtistId(name);
    if (!artistId) return;
    const rows = await getArtistTopTracks(artistId, 12).catch(() => []);
    const tracks = ((rows as any[]) || []).map(transformTrack) as Track[];
    if (tracks.length) playCollection(tracks);
  }, [playCollection]);

  const saved = new Set(liked.map((t) => `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`));
  const recent = history.filter((t) => !saved.has(`${t.title.toLowerCase()}|${t.artist.toLowerCase()}`));

  const items: QuickItem[] = [];
  if (liked.length) {
    items.push({
      key: "liked",
      title: "Liked Songs",
      sub: `${liked.length} songs`,
      artwork: liked[0]?.artwork || "",
      heart: true,
      onOpen: () => navigate("/liked"),
      onPlay: () => playCollection(liked),
    });
  }
  for (const p of playlists.slice(0, 3)) {
    items.push({
      key: `pl-${p.id}`,
      title: p.name,
      sub: "Playlist",
      artwork: p.cover_image || "",
      onOpen: () => navigate(`/playlist/${p.id}`),
      onPlay: () => playPlaylist(p.id),
    });
  }
  for (const a of albums.slice(0, 2)) {
    items.push({
      key: `al-${a.id}`,
      title: a.title,
      sub: `Album • ${a.artist}`,
      artwork: a.artwork || "",
      onOpen: () => navigate(`/album/${a.id}`),
      onPlay: () => playAlbum(a.id),
    });
  }
  for (const a of artists.slice(0, 2)) {
    items.push({
      key: `ar-${a.name}`,
      title: a.name,
      sub: "Artist",
      artwork: a.avatar || "",
      onOpen: () => navigate(`/search?q=${encodeURIComponent(a.name)}`),
      onPlay: () => playArtist(a.name),
    });
  }

  const needed = Math.max(0, SLOTS - items.length - recent.length);
  useEffect(() => {
    if (needed === 0) { setFiller([]); return; }
    let cancelled = false;
    getChart(20)
      .then((rows: any[]) => {
        if (cancelled) return;
        setFiller((rows || []).map(transformTrack) as Track[]);
      })
      .catch(() => { /* library + history only is fine */ });
    return () => { cancelled = true; };
  }, [needed]);

  const seen = new Set([...saved, ...items.map((i) => i.key)]);
  const songs = [
    ...recent,
    ...filler.filter((t) => !seen.has(`${t.title.toLowerCase()}|${t.artist.toLowerCase()}`)),
  ].slice(0, Math.max(0, SLOTS - items.length));

  for (const t of songs) {
    items.push({
      key: `tr-${t.id}`,
      title: t.title,
      sub: t.artist,
      artwork: t.artwork || "",
      onOpen: () => playCollection([t, ...songs.filter((s) => s.id !== t.id)], songs.indexOf(t)),
      onPlay: () => playCollection([t, ...songs.filter((s) => s.id !== t.id)], songs.indexOf(t)),
    });
  }

  if (items.length === 0) return null;

  return (
    <section className="mb-6 grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-x-3 lg:gap-y-2">
      {items.slice(0, SLOTS).map((it, idx) => (
        <div key={it.key} className={`group relative min-w-0 ${idx >= 4 ? "hidden lg:block" : ""}`}>
          <Button
            variant="ghost"
            onClick={it.onOpen}
            className="flex h-[48px] w-full min-w-0 justify-start gap-2.5 overflow-hidden rounded-[4px] bg-foreground/10 p-0 pr-2 text-left transition-colors hover:bg-foreground/20"
          >
            {it.heart ? (
              <span className="flex h-full w-[48px] shrink-0 items-center justify-center bg-gradient-to-br from-primary to-primary/40">
                <Heart className="h-4 w-4 text-primary-foreground" fill="currentColor" />
              </span>
            ) : (
              <img src={it.artwork || "/placeholder.svg"} alt="" loading="lazy" className="h-full w-[48px] shrink-0 object-cover" />
            )}
            <span className="line-clamp-2 min-w-0 flex-1 whitespace-normal text-[12px] font-bold leading-tight text-foreground lg:text-sm">{it.title}</span>
          </Button>
          <button
            onClick={it.onPlay}
            aria-label={`Play ${it.title}`}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100"
          >
            <Play className="ml-0.5 h-3.5 w-3.5" fill="currentColor" />
          </button>
        </div>
      ))}
    </section>
  );
}

