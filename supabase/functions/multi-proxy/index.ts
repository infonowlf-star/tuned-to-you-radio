import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Multi-platform music proxy (YouTube-free download path).
 *  ?mode=resolve&q=artist title&t=title  → [{stream_url, platform, title, mimeType}]
 *  ?mode=stream&url=...&name=...          → range-aware byte relay (CORS-safe)
 * Order: BitChute → Rumble → DTube → Odysee/LBRY → PeerTube → Piped.
 * Public endpoint (verify_jwt=false); no user data is touched.
 */

type Hit = { stream_url: string; platform: string; title: string; mimeType: string };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const PIPED = ["https://api.piped.private.coffee", "https://pipedapi.adminforge.de", "https://pipedapi.kavin.rocks"];
const STREAM_HOSTS = [
  "bitchute.com", "rumble.com", "rmbl.ws", "1a-1791.com", "d.tube", "ipfs.io", "dweb.link",
  "cloudflare-ipfs.com", "odycdn.com", "odysee.com", "lbry.tv", "googlevideo.com",
  "private.coffee", "adminforge.de", "kavin.rocks",
];

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function get(url: string, init: RequestInit = {}, ms = 8000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { ...init, signal: c.signal, headers: { "User-Agent": UA, ...(init.headers || {}) } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r;
  } finally { clearTimeout(t); }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function matches(want: string, got: string) {
  const w = norm(want).split(" ").filter((x) => x.length > 2);
  const g = norm(got);
  if (!w.length) return g.includes(norm(want));
  return w.filter((x) => g.includes(x)).length >= Math.ceil(w.length * 0.6);
}

async function bitchute(q: string, t: string): Promise<Hit | null> {
  const r = await get("https://api.bitchute.com/api/beta/search/videos", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ offset: 0, limit: 10, query: q, sensitivity_id: "normal", sort: "new" }),
  });
  const d = await r.json();
  for (const v of d?.videos || []) {
    if (!matches(t, v.video_name || "")) continue;
    try {
      const m = await (await get("https://api.bitchute.com/api/beta/video/media", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ video_id: v.video_id }),
      })).json();
      if (m?.media_url) return { stream_url: m.media_url, platform: "bitchute", title: v.video_name, mimeType: "video/mp4" };
    } catch { /* next */ }
  }
  return null;
}

async function rumble(q: string, t: string): Promise<Hit | null> {
  const html = await (await get(`https://rumble.com/search/video?q=${encodeURIComponent(q)}`)).text();
  const links = [...html.matchAll(/href="(\/v[a-z0-9]+-[^"]+\.html)[^"]*"[^>]*>[\s\S]{0,400}?title="([^"]+)"/gi)].slice(0, 6);
  const pages = links.length ? links : [...html.matchAll(/href="(\/v[a-z0-9]+-([^"]+)\.html)/gi)].slice(0, 6);
  for (const l of pages) {
    const title = (l[2] || "").replace(/-/g, " ");
    if (!matches(t, title)) continue;
    try {
      const page = await (await get(`https://rumble.com${l[1]}`)).text();
      const embed = page.match(/"embedUrl":\s*"https:\/\/rumble\.com\/embed\/([a-z0-9]+)/i)?.[1];
      if (!embed) continue;
      const e = await (await get(`https://rumble.com/embedJS/u3/?request=video&ver=2&v=${embed}`)).json();
      const mp4 = e?.ua?.mp4 || e?.ua?.audio || {};
      const keys = Object.keys(mp4).sort((a, b) => Number(a) - Number(b));
      const url = keys.length ? mp4[keys[0]]?.url : e?.u?.mp4?.url;
      if (url) return { stream_url: url, platform: "rumble", title: e?.title || title, mimeType: "video/mp4" };
    } catch { /* next */ }
  }
  return null;
}

async function dtube(q: string, t: string): Promise<Hit | null> {
  const d = await (await get(`https://avalon.d.tube/search/content?q=${encodeURIComponent(q)}`, {}, 6000)).json();
  for (const h of d?.hits?.hits || d || []) {
    const c = h._source || h;
    const title = c?.json?.title || "";
    if (!matches(t, title)) continue;
    const files = c?.json?.files || {};
    const ipfs = files.ipfs?.vid?.["480"] || files.ipfs?.vid?.["240"] || files.ipfs?.vid?.src;
    const btfs = files.btfs?.vid?.src;
    if (ipfs) return { stream_url: `https://ipfs.io/ipfs/${ipfs}`, platform: "dtube", title, mimeType: "video/mp4" };
    if (btfs) return { stream_url: `https://player.d.tube/btfs/${btfs}`, platform: "dtube", title, mimeType: "video/mp4" };
  }
  return null;
}

async function odysee(q: string, t: string): Promise<Hit | null> {
  const hits = await (await get(`https://lighthouse.odysee.tv/search?s=${encodeURIComponent(q)}&size=8&mediaType=audio,video`)).json();
  for (const h of hits || []) {
    if (!matches(t, h.title || h.name || "")) continue;
    try {
      const r = await (await get("https://api.na-backend.odysee.com/api/v1/proxy?m=get", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method: "get", params: { uri: `lbry://${h.name}#${h.claimId}`, save_file: false } }),
      })).json();
      const url = r?.result?.streaming_url || `https://player.odycdn.com/api/v4/streams/free/${h.name}/${h.claimId}`;
      return { stream_url: url, platform: "odysee", title: h.title || h.name, mimeType: r?.result?.mime_type || "audio/mpeg" };
    } catch { /* next */ }
  }
  return null;
}

async function peertube(q: string, t: string): Promise<Hit | null> {
  const d = await (await get(`https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}&count=10`)).json();
  for (const v of d?.data || []) {
    if (!matches(t, v.name || "")) continue;
    const host = v.account?.host || v.channel?.host;
    if (!host || !v.uuid) continue;
    try {
      const x = await (await get(`https://${host}/api/v1/videos/${v.uuid}`)).json();
      const files = [...(x.files || []), ...(x.streamingPlaylists || []).flatMap((p: any) => p.files || [])]
        .sort((a: any, b: any) => (a.size || 0) - (b.size || 0));
      const f = files.find((y: any) => y.fileDownloadUrl);
      if (f) return { stream_url: f.fileDownloadUrl, platform: "peertube", title: x.name, mimeType: "video/mp4" };
    } catch { /* next */ }
  }
  return null;
}

async function piped(q: string, t: string, id?: string): Promise<Hit | null> {
  for (const base of PIPED) {
    try {
      let vid = id;
      if (!vid) {
        const s = await (await get(`${base}/search?q=${encodeURIComponent(q)}&filter=music_songs`, {}, 5000)).json();
        vid = (s?.items || []).find((i: any) => i.url && matches(t, i.title || ""))?.url?.split("v=")[1];
      }
      if (!vid) continue;
      const d = await (await get(`${base}/streams/${vid}`, {}, 6000)).json();
      const a = (d.audioStreams || []).filter((x: any) => x.url).sort((x: any, y: any) => (y.bitrate || 0) - (x.bitrate || 0))[0];
      if (a) return { stream_url: a.url, platform: "piped", title: d.title, mimeType: (a.mimeType || "audio/mp4").split(";")[0] };
    } catch { /* next */ }
  }
  return null;
}

function allowed(u: string) {
  try {
    const p = new URL(u);
    if (p.protocol !== "https:") return false;
    const h = p.hostname.toLowerCase();
    // PeerTube instances are federated (any host) — allow known media paths.
    if (/\/(static|download)\/(web-videos|videos|streaming-playlists)\//.test(p.pathname)) return true;
    return STREAM_HOSTS.some((a) => h === a || h.endsWith(`.${a}`));
  } catch { return false; }
}

async function relay(req: Request, url: string, name: string) {
  if (!allowed(url)) return json({ error: "unsupported media host" }, 400);
  const headers: Record<string, string> = { "User-Agent": UA };
  const range = req.headers.get("range");
  if (range) headers.Range = range;
  const up = await fetch(url, { headers, redirect: "follow" });
  if (!up.ok && up.status !== 206) return json({ error: `upstream HTTP ${up.status}` }, 502);
  const out = new Headers(corsHeaders);
  for (const k of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const v = up.headers.get(k);
    if (v) out.set(k, v);
  }
  out.set("Access-Control-Expose-Headers", "Content-Length, Content-Range, Content-Type");
  if (name) out.set("Content-Disposition", `attachment; filename="${name.replace(/[^\w .-]/g, "_").slice(0, 90)}"`);
  return new Response(up.body, { status: up.status, headers: out });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const u = new URL(req.url);
  const mode = u.searchParams.get("mode") || "resolve";
  try {
    if (mode === "stream") {
      const target = u.searchParams.get("url") || "";
      if (!target || target.length > 4000) return json({ error: "url required" }, 400);
      return await relay(req, target, u.searchParams.get("name") || "");
    }
    const q = (u.searchParams.get("q") || "").slice(0, 200).trim();
    const t = (u.searchParams.get("t") || q).slice(0, 200).trim();
    const id = u.searchParams.get("id") || undefined;
    if (!q) return json({ error: "q required" }, 400);
    const only = u.searchParams.get("platform");
    const all: Record<string, () => Promise<Hit | null>> = {
      bitchute: () => bitchute(q, t), rumble: () => rumble(q, t), dtube: () => dtube(q, t),
      odysee: () => odysee(q, t), peertube: () => peertube(q, t), piped: () => piped(q, t, id),
    };
    const names = only && all[only] ? [only] : Object.keys(all);
    // Run in parallel for speed, keep priority order in the output.
    const settled = await Promise.allSettled(names.map((n) => all[n]()));
    const results = settled.flatMap((s) => (s.status === "fulfilled" && s.value ? [s.value] : []));
    const errors = settled.flatMap((s, i) => (s.status === "rejected" ? [`${names[i]}: ${String(s.reason?.message || s.reason)}`] : []));
    return json({ results, errors });
  } catch (e) {
    return json({ results: [], error: e instanceof Error ? e.message : String(e) }, 200);
  }
});
