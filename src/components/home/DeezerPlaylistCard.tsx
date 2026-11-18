import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PastelMixCard } from "./PastelMixCard";
import { getPlaylistTracks, transformTrack } from "@/services/deezer";
import { usePlayer } from "@/context/PlayerContext";
import type { Track } from "@/data/mockData";

const cache = new Map<string, any[]>();

/** Real Deezer playlist shown as a pastel card with three round artist photos. */
export function DeezerPlaylistCard({ playlist, index }: { playlist: { id: string | number; title: string; cover: string; creator?: string }; index: number }) {
  const navigate = useNavigate();
  const { playTrack } = usePlayer();
  const id = String(playlist.id).replace("deezer-", "");
  const [rows, setRows] = useState<any[]>(cache.get(id) || []);
  useEffect(() => {
    if (cache.has(id)) return;
    getPlaylistTracks(id, 12).then((r: any[]) => { cache.set(id, r || []); setRows(r || []); }).catch(() => {});
  }, [id]);
  const pics: string[] = [];
  const names: string[] = [];
  for (const r of rows) {
    const n = r?.artist?.name; const p = r?.artist?.picture_medium || r?.album?.cover_medium;
    if (n && p && !names.includes(n)) { names.push(n); pics.push(p); }
    if (pics.length === 3) break;
  }
  const images = pics.length ? pics : [playlist.cover || "/placeholder.svg"];
  const sub = names.length ? `${names.join(", ")} and more` : (playlist.creator ? `By ${playlist.creator}` : "Playlist");
  return (
    <PastelMixCard index={index} badge="PLAYLIST" variant="mix" title={playlist.title} images={images} sub={sub}
      onClick={() => navigate(`/playlist/${id}`)}
      onPlay={async () => {
        const list = rows.length ? rows : await getPlaylistTracks(id, 25).catch(() => []);
        const tr = (list as any[]).map((r) => transformTrack(r)) as unknown as Track[];
        if (tr.length) playTrack(tr[0], tr);
      }} />
  );
}
