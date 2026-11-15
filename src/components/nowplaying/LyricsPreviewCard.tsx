import { useEffect, useState } from "react";
import { fetchLyrics } from "@/services/lyricsLookup";
import { toggleDesktopLyrics } from "@/hooks/useDesktopLyrics";

/** Spotify-style "Lyrics preview" card under the now-playing video. */
export function LyricsPreviewCard({ title, artist, maxLines = 2 }: { title: string; artist: string; maxLines?: number }) {
  const [lines, setLines] = useState<string[] | null>(null);
  useEffect(() => {
    let off = false;
    setLines(null);
    fetchLyrics(title, artist).then((r) => {
      if (off) return;
      const raw = r.syncedLyrics || r.lyrics || "";
      const ls = raw.split("\n").map((l) => l.replace(/^\[[^\]]*\]\s*/, "").trim()).filter(Boolean);
      setLines(ls);
    }).catch(() => !off && setLines([]));
    return () => { off = true; };
  }, [title, artist]);
  if (lines && !lines.length) return null;
  return (
    <button onClick={() => toggleDesktopLyrics()} className="mt-4 block w-full rounded-lg bg-[hsl(0_80%_31%)] p-4 text-left transition hover:brightness-110">
      <p className="mb-2 text-base font-bold text-white">Lyrics preview</p>
      {lines ? lines.slice(0, maxLines).map((l, i) => (
        <p key={i} className="text-lg font-bold leading-snug text-white">{l}</p>
      )) : <div className="h-16 animate-pulse rounded bg-primary-foreground/20" />}
    </button>
  );
}
