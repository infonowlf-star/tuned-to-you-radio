/**
 * Real podcast episodes from YouTube, fetched through Piped instances first
 * and the app's YouTube search as a backup.
 */
import { searchYouTubeVideos } from "@/services/musicApi";

export interface PodcastEpisode {
  videoId: string;
  title: string;
  show: string;
  thumbnail: string;
  durationSec: number;
  uploaded: string;
}

const INSTANCES = ["https://api.piped.private.coffee", "https://pipedapi.adminforge.de", "https://pipedapi.kavin.rocks"];
export const PODCAST_SHOWS = ["The Diary Of A CEO podcast", "Huberman Lab podcast", "The Psychology of your 20s podcast", "Jim Rohn motivation", "Joe Rogan Experience podcast", "48 Laws of Power audiobook"];

async function piped(q: string): Promise<PodcastEpisode[]> {
  for (const base of INSTANCES) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch(`${base}/search?q=${encodeURIComponent(q)}&filter=videos`, { signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) continue;
      const j = await r.json();
      const items = (j.items || []).filter((x: any) => x.url && (x.duration ?? 0) > 600);
      if (items.length) return items.map((x: any) => ({
        videoId: String(x.url).split("v=")[1] || "",
        title: x.title, show: x.uploaderName || "", thumbnail: x.thumbnail,
        durationSec: x.duration || 0, uploaded: x.uploadedDate || "",
      }));
    } catch { /* next instance */ }
  }
  return [];
}

function isoToSec(d?: string | number) {
  if (typeof d === "number") return d;
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || "");
  return m ? (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)) : 0;
}

export async function getPodcastEpisodes(): Promise<PodcastEpisode[]> {
  const lists = await Promise.all(PODCAST_SHOWS.map(async (q) => {
    const p = await piped(q);
    if (p.length) return p.slice(0, 2);
    const yt = await searchYouTubeVideos(q, 3).catch(() => []);
    return yt.slice(0, 2).map((v: any) => ({
      videoId: v.id?.videoId || v.id, title: v.title, show: v.channelTitle || "",
      thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      durationSec: isoToSec(v.duration), uploaded: v.publishedAt ? new Date(v.publishedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "",
    }));
  }));
  // Interleave shows so the row doesn't show one show twice in a row.
  const out: PodcastEpisode[] = [];
  for (let i = 0; i < 2; i++) for (const l of lists) if (l[i]?.videoId) out.push(l[i]);
  return out;
}
