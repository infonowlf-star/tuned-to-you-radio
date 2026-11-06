/**
 * Multi-platform music proxy: finds a song on PeerTube, Odysee or Piped
 * audio-only streams and returns a direct downloadable URL. Each platform
 * is tried in order; a failing one falls through to the next.
 */
import type { Track } from "@/data/mockData";

export interface ProxyResult {
  stream_url: string;
  platform: "peertube" | "odysee" | "piped";
  title: string;
  mimeType: string;
}

const PEERTUBE_SEARCH = "https://sepiasearch.org/api/v1/search/videos";
const ODYSEE_SEARCH = "https://lighthouse.odysee.tv/search";
const ODYSEE_API = "https://api.na-backend.odysee.com/api/v1/proxy";
const PIPED = [
  "https://api.piped.private.coffee",
  "https://pipedapi.adminforge.de",
  "https://pipedapi.drgns.space",
  "https://pipedapi.kavin.rocks",
];

async function getJson(url: string, init?: RequestInit, ms = 7000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Title must mention the song name, otherwise it's a wrong match. */
function matches(track: Track, title: string) {
  const want = norm(track.title).split(" ").filter((w) => w.length > 2);
  const got = norm(title);
  if (!want.length) return got.includes(norm(track.title));
  return want.filter((w) => got.includes(w)).length >= Math.ceil(want.length * 0.6);
}

async function viaPeerTube(track: Track, q: string): Promise<ProxyResult | null> {
  const data = await getJson(`${PEERTUBE_SEARCH}?search=${encodeURIComponent(q)}&count=10`);
  for (const v of data?.data || []) {
    if (!matches(track, v.name || "")) continue;
    const host = v.account?.host || v.channel?.host;
    if (!host || !v.uuid) continue;
    try {
      const d = await getJson(`https://${host}/api/v1/videos/${v.uuid}`);
      const files = [...(d.files || []), ...((d.streamingPlaylists || []).flatMap((p: any) => p.files || []))];
      files.sort((a: any, b: any) => (a.size || 0) - (b.size || 0));
      const f = files.find((x: any) => x.fileDownloadUrl);
      if (f) return { stream_url: f.fileDownloadUrl, platform: "peertube", title: d.name, mimeType: "video/mp4" };
    } catch { /* next */ }
  }
  return null;
}

async function viaOdysee(track: Track, q: string): Promise<ProxyResult | null> {
  const hits = await getJson(`${ODYSEE_SEARCH}?s=${encodeURIComponent(q)}&size=8&mediaType=audio,video`);
  for (const h of hits || []) {
    if (!matches(track, h.title || h.name || "")) continue;
    try {
      const res = await getJson(`${ODYSEE_API}?m=get`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "get", params: { uri: `lbry://${h.name}#${h.claimId}`, save_file: false } }),
      });
      const url = res?.result?.streaming_url;
      if (url) return { stream_url: url, platform: "odysee", title: h.title || h.name, mimeType: res?.result?.mime_type || "audio/mpeg" };
    } catch { /* next */ }
  }
  return null;
}

async function viaPiped(track: Track, q: string): Promise<ProxyResult | null> {
  for (const base of PIPED) {
    try {
      const s = await getJson(`${base}/search?q=${encodeURIComponent(q)}&filter=music_songs`, undefined, 5000);
      const item = (s?.items || []).find((i: any) => i.url && matches(track, i.title || ""));
      const id = track.youtubeId || item?.url?.split("v=")[1];
      if (!id) continue;
      const d = await getJson(`${base}/streams/${id}`, undefined, 5000);
      const a = (d.audioStreams || []).filter((x: any) => x.url).sort((x: any, y: any) => (y.bitrate || 0) - (x.bitrate || 0))[0];
      if (a) return { stream_url: a.url, platform: "piped", title: d.title, mimeType: (a.mimeType || "audio/mp4").split(";")[0] };
    } catch { /* next instance */ }
  }
  return null;
}

/** Try every platform in order and return the first working stream. */
export async function resolveMultiPlatform(track: Track): Promise<ProxyResult[]> {
  const q = `${track.artist} ${track.title}`;
  const out: ProxyResult[] = [];
  for (const fn of [viaPeerTube, viaOdysee, viaPiped]) {
    try {
      const r = await fn(track, q);
      if (r) out.push(r);
    } catch { /* platform down, try next */ }
  }
  return out;
}
