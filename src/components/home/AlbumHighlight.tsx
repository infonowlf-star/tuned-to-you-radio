import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Play } from "lucide-react";
import { getEditorialReleases, getAlbumTracks, transformAlbum, transformTrack } from "@/services/deezer";
import { usePlayer } from "@/context/PlayerContext";
import type { Track } from "@/data/mockData";

/** Phone Home spotlight: one new album, Play starts it, the cover opens it. */
export function AlbumHighlight() {
  const navigate = useNavigate();
  const { playCollection } = usePlayer();
  const { data: album } = useQuery({
    queryKey: ["home-album-highlight"],
    staleTime: 6 * 60 * 60 * 1000,
    queryFn: async () => {
      const rows = ((await getEditorialReleases(10).catch(() => [])) as any[]).map(transformAlbum).filter((a) => a.cover);
      // Changes once a day, stable during the day.
      return rows.length ? rows[new Date().getDate() % rows.length] : null;
    },
  });
  if (!album) return null;
  const play = async () => {
    const rows = (await getAlbumTracks(album.id).catch(() => [])) as any[];
    const tracks = (rows || []).map((r) => ({ ...transformTrack(r), album: album.title, artwork: album.cover })) as Track[];
    if (tracks.length) playCollection(tracks);
  };
  return (
    <section className="flex items-stretch overflow-hidden rounded-lg bg-secondary">
      <button onClick={() => navigate(`/album/${album.id}`)} className="aspect-square w-[42%] shrink-0" aria-label={`Open ${album.title}`}>
        <img src={album.cover} alt="" className="h-full w-full object-cover" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col justify-between p-3">
        <button onClick={() => navigate(`/album/${album.id}`)} className="min-w-0 text-left">
          <span className="text-[11px] font-semibold text-muted-foreground">New album</span>
          <span className="mt-0.5 line-clamp-2 block text-[16px] font-bold leading-tight text-foreground">{album.title}</span>
          <span className="mt-1 block truncate text-[13px] text-muted-foreground">Album • {album.artist}</span>
        </button>
        <button onClick={play} aria-label={`Play ${album.title}`} className="flex h-10 w-10 items-center justify-center self-end rounded-full bg-primary text-primary-foreground active:scale-95">
          <Play className="ml-0.5 h-4 w-4" fill="currentColor" />
        </button>
      </div>
    </section>
  );
}
