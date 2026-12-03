import { useNavigate } from "react-router-dom";
import { PlaylistCard } from "./cards/UnifiedCards";

export function DeezerPlaylistCard({ playlist }: { playlist: { id: string | number; title: string; cover: string; creator?: string }; index?: number }) {
  const navigate = useNavigate();
  const id = String(playlist.id).replace("deezer-", "");
  return (
    <PlaylistCard
      playlist={playlist}
      onClick={() => navigate(`/playlist/${id}`)}
    />
  );
}
