import { useEffect, useState } from "react";
import { Home, Search, Library, Radio, Heart, Clock3, Plus, Music2 } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { AppLogo } from "@/components/brand/AppLogo";
import { Button } from "@/components/ui/button";
import { getUserPlaylists, type PlaylistRow } from "@/services/playlistService";
import { getLikedSongs, getLikedAlbums, getLikedArtists } from "@/pages/Library";
import { getPlaylistTracks } from "@/services/playlistService";
import type { Track } from "@/data/mockData";
import { cn } from "@/lib/utils";

const primary = [
  { path: "/home", label: "Home", icon: Home },
  { path: "/search", label: "Search", icon: Search },
  { path: "/radio", label: "Radio", icon: Radio },
];

export function DesktopSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [playlists, setPlaylists] = useState<PlaylistRow[]>([]);
  const [liked, setLiked] = useState<Track[]>([]);
  const [albums, setAlbums] = useState(getLikedAlbums());
  const [artists, setArtists] = useState(getLikedArtists());
  const [tab, setTab] = useState<"Playlists" | "Artists" | "Albums" | null>(null);

  useEffect(() => {
    const syncLiked = () => { setLiked(getLikedSongs()); setAlbums(getLikedAlbums()); setArtists(getLikedArtists()); };
    // Playlists without a cover use their first song's artwork.
    const syncPlaylists = () => getUserPlaylists().then(async (rows) => {
      const withCovers = await Promise.all(rows.map(async (p) => {
        if (p.cover_image) return p;
        const first = (await getPlaylistTracks(p.id).catch(() => [])).find((t) => t.track_artwork);
        return { ...p, cover_image: first?.track_artwork ?? null };
      }));
      setPlaylists(withCovers);
    }).catch(() => undefined);
    syncLiked();
    syncPlaylists();
    window.addEventListener("liked-updated", syncLiked);
    window.addEventListener("playlists-updated", syncPlaylists);
    return () => { window.removeEventListener("liked-updated", syncLiked); window.removeEventListener("playlists-updated", syncPlaylists); };
  }, [location.pathname]);

  return (
    <aside className="hidden h-full min-h-0 w-[220px] shrink-0 flex-col gap-2 lg:flex xl:w-[240px] 2xl:w-[260px]">
      <nav className="rounded-lg bg-background-elevated px-2 py-2">
        {primary.slice(0, 2).map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} className={({ isActive }) => cn("flex items-center gap-4 rounded-md px-3 py-2.5 text-[15px] font-bold transition-colors", isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
            <Icon className="h-6 w-6" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto rounded-lg bg-background-elevated px-2 pb-6 pt-3">
        <div className="mb-3 flex items-center justify-between px-2">
          <NavLink to="/library" className="flex items-center gap-3 text-[15px] font-bold text-foreground"><Library className="h-6 w-6" /> Your Library</NavLink>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-secondary" onClick={() => navigate("/create-playlist")} aria-label="Create playlist">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {playlists.length === 0 && liked.length === 0 && albums.length === 0 && (
          <div className="mb-4 space-y-4 px-1">
            <div className="rounded-lg bg-muted/50 px-5 py-4">
              <p className="text-[15px] font-bold text-foreground">Create your first playlist</p>
              <p className="mt-1 text-[13px] text-foreground/90">It's easy, we'll help you</p>
              <button onClick={() => navigate("/create-playlist")} className="mt-5 rounded-full bg-foreground px-4 py-1.5 text-[13px] font-bold text-background transition-transform hover:scale-105">Create playlist</button>
            </div>
            <div className="rounded-lg bg-muted/50 px-5 py-4">
              <p className="text-[15px] font-bold text-foreground">Let's find some podcasts to follow</p>
              <p className="mt-1 text-[13px] text-foreground/90">We'll keep you updated on new episodes</p>
              <button onClick={() => navigate("/podcasts")} className="mt-5 rounded-full bg-foreground px-4 py-1.5 text-[13px] font-bold text-background transition-transform hover:scale-105">Browse podcasts</button>
            </div>
          </div>
        )}
        {(playlists.length > 0 || liked.length > 0 || albums.length > 0) && <div className="mb-3 flex flex-wrap gap-2 px-2">
           {(["Playlists", "Artists", "Albums"] as const).map((l) => (
            <button key={l} onClick={() => setTab(tab === l ? null : l)} className={cn("rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors", tab === l ? "bg-foreground text-background" : "bg-secondary text-foreground hover:bg-muted")}>{l}</button>
          ))}
        </div>}
        <div className="mb-2 flex items-center justify-between px-2 text-muted-foreground">
          <Search className="h-4 w-4" />
          <span className="flex items-center gap-1.5 text-[13px]">Recents <Clock3 className="h-3.5 w-3.5" /></span>
        </div>
        <button onClick={() => navigate("/liked")} className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60">
          {liked[0]?.artwork
            ? <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded"><img src={liked[0].artwork} alt="" className="h-full w-full object-cover" /><span className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary"><Heart className="h-2.5 w-2.5 text-primary-foreground" fill="currentColor" /></span></span>
            : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-accent to-primary"><Heart className="h-5 w-5 text-primary-foreground" fill="currentColor" /></span>}
          <span className="min-w-0">
            <span className="block truncate text-[15px] font-semibold text-sidebar-foreground">Liked Songs</span>
            <span className="block text-[13px] text-muted-foreground">Playlist • {liked.length} songs</span>
          </span>
        </button>


        {(tab === null || tab === "Artists") && artists.length > 0 && (
          <div className="mt-2">
            {artists.map((a) => (
              <button key={a.name} onClick={() => navigate(`/artist/${encodeURIComponent(a.name)}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60">
                <img src={a.avatar || "/placeholder.svg"} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                <span className="min-w-0"><span className="block truncate text-[15px] font-semibold text-sidebar-foreground">{a.name}</span><span className="block text-[13px] text-muted-foreground">Artist</span></span>
              </button>
            ))}
          </div>
        )}
        {(tab === null || tab === "Playlists") && playlists.length > 0 && (
          <div className="mt-4">
            <span className="mb-1 block px-2 text-[11px] font-bold uppercase text-muted-foreground">Playlists</span>
            {playlists.map((p) => (
              <button
                key={p.id}
                onClick={() => navigate(`/user-playlist/${p.id}`)}
                className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60"
              >
                {p.cover_image
                  ? <img src={p.cover_image} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />

                  : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-secondary"><Music2 className="h-4 w-4 text-muted-foreground" /></span>}
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-sidebar-foreground">{p.name}</span>
                  <span className="block text-[13px] text-muted-foreground">Playlist</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {(tab === null || tab === "Albums") && albums.length > 0 && (
          <div className="mt-4">
            <span className="mb-1 block px-2 text-[11px] font-bold uppercase text-muted-foreground">Albums</span>
            {albums.map((a) => (
              <button key={a.id} onClick={() => navigate(`/album/${a.id}`)} className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60">
                <img src={a.artwork || "/placeholder.svg"} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-sidebar-foreground">{a.title}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">Album • {a.artist}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {liked.length > 0 && (
          <div className="mt-4">
            <span className="mb-1 block px-2 text-[11px] font-bold uppercase text-muted-foreground">Saved songs</span>
            {liked.slice(0, 20).map((track) => (
              <button
                key={`${track.title}-${track.artist}`}
                onClick={() => navigate("/liked")}
                className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/60"
              >
                <img src={track.artwork || "/placeholder.svg"} alt="" className="h-12 w-12 shrink-0 rounded object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-sidebar-foreground">{track.title}</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{track.artist}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
