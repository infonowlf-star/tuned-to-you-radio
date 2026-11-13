import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { useLikedSongs, likedSongToTrack } from "@/hooks/useLikedSongs";
import type { Track } from "@/data/mockData";
import { DetailPage, totalLength } from "@/components/detail/DetailPage";

/** Gradient heart cover, rendered as an image so it fits the album layout. */
const LIKED_COVER = "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4b2bd6"/><stop offset="1" stop-color="#c4efd9"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/><path d="M150 228s-70-42-70-94a38 38 0 0 1 70-20 38 38 0 0 1 70 20c0 52-70 94-70 94z" fill="#fff"/></svg>`,
);

export default function LikedSongs() {
  const { songs, loading } = useLikedSongs();
  const tracks: Track[] = useMemo(() => songs.map(likedSongToTrack), [songs]);

  if (loading && !tracks.length) {
    return <div className="flex min-h-screen items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <DetailPage
      cover={LIKED_COVER}
      title="Liked Songs"
      typeLabel="Playlist"
      meta={[`${tracks.length} ${tracks.length === 1 ? "song" : "songs"}`, totalLength(tracks)]}
      tracks={tracks}
      group={{ groupKey: "liked-songs", groupName: "Liked Songs", groupType: "playlist" }}
    >
      {!tracks.length && (
        <div className="px-6 py-12 text-center">
          <p className="mb-1 text-sm font-semibold text-foreground">No liked songs yet</p>
          <p className="text-xs text-muted-foreground">Tap the heart on any song to save it here</p>
        </div>
      )}
    </DetailPage>
  );
}
