/**
 * Multi-platform music proxy. Asks the `multi-proxy` server function to find
 * the song on BitChute, Rumble, DTube, Odysee, PeerTube and Piped, then
 * streams the file back through the same server (no CORS/IP blocks).
 */
import type { Track } from "@/data/mockData";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/integrations/supabase/config";

export interface ProxyResult {
  stream_url: string;
  platform: string;
  title: string;
  mimeType: string;
}

export const MULTI_PROXY = `${SUPABASE_URL}/functions/v1/multi-proxy`;
const headers = { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}` };

export async function resolveMultiPlatform(track: Track): Promise<ProxyResult[]> {
  const q = `${track.artist} ${track.title}`;
  const p = new URLSearchParams({ mode: "resolve", q, t: track.title });
  if (track.youtubeId) p.set("id", track.youtubeId);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(`${MULTI_PROXY}?${p}`, { headers, signal: ctrl.signal });
    if (!r.ok) return [];
    const d = await r.json();
    return Array.isArray(d?.results) ? d.results : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** URL that relays the stream bytes through the server. */
export function relayUrl(url: string, name: string) {
  return `${MULTI_PROXY}?${new URLSearchParams({ mode: "stream", url, name, apikey: SUPABASE_PUBLISHABLE_KEY })}`;
}
