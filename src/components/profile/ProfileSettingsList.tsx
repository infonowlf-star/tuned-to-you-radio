import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { artworkShapePref, applyArtworkShape } from "@/hooks/useUiPrefs";

type Row = { key: string; label: string; desc?: string; to?: string };
const SECTIONS: { title: string; rows: Row[] }[] = [
  { title: "Data Saver", rows: [
    { key: "dataSaver", label: "Data Saver", desc: "Sets your music quality to low and disables canvas" },
    { key: "lowArtwork", label: "Low-res artwork", desc: "Load smaller cover images on mobile data" },
  ] },
  { title: "Playback", rows: [
    { key: "gapless", label: "Gapless", desc: "Allows gapless playback" },
    { key: "automix", label: "Automix", desc: "Smooth transitions between songs on playlists" },
    { key: "normalize", label: "Normalize volume", desc: "Set the same volume level for all songs" },
    { key: "autoplay", label: "Autoplay", desc: "Keep listening to similar songs when your music ends" },
    { key: "explicit", label: "Allow explicit content", desc: "Play content rated explicit" },
    { key: "canvas", label: "Canvas", desc: "Display short looping visuals on tracks" },
    { key: "mono", label: "Mono audio", desc: "Left and right speakers play the same audio" },
    { key: "eq", label: "Equalizer", to: "/equalizer" },
    { key: "sleep", label: "Sleep timer", to: "/sleep-timer" },
  ] },
  { title: "Offline mode", rows: [
    { key: "offline", label: "Offline", desc: "Only play music you have downloaded" },
    { key: "wifiDownload", label: "Download using Wi-Fi only" },
  ] },
  { title: "Social", rows: [
    { key: "privateSession", label: "Private session", desc: "Temporarily listen privately" },
    { key: "shareActivity", label: "Share my listening activity" },
    { key: "recentArtists", label: "Show recently played artists" },
  ] },
  { title: "Notifications", rows: [
    { key: "notifyReleases", label: "New releases from artists you follow" },
    { key: "notifyPlaylists", label: "Playlist updates" },
    { key: "notifyRecs", label: "Recommended music" },
  ] },
  { title: "Display & storage", rows: [
    { key: "lyricsAuto", label: "Show lyrics by default" },
    { key: "reduceMotion", label: "Reduce motion" },
    { key: "liked", label: "Liked songs", to: "/liked" },
    { key: "recent", label: "Recently played", to: "/recently-played" },
    { key: "premium", label: "Premium plans", to: "/premium" },
    { key: "settings", label: "All settings", to: "/settings" },
  ] },
];

const STORE = "routenet-profile-toggles";

export function ProfileSettingsList() {
  const nav = useNavigate();
  const [vals, setVals] = useState<Record<string, boolean>>(() => {
    try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch { return {}; }
  });
  const set = (k: string, v: boolean) => {
    const next = { ...vals, [k]: v };
    setVals(next);
    localStorage.setItem(STORE, JSON.stringify(next));
    // Live side effects so each switch actually changes the app.
    if (k === "reduceMotion") document.documentElement.classList.toggle("reduce-motion", v);
    if (k === "gapless" || k === "automix") window.dispatchEvent(new Event("crossfade-prefs-changed"));
    if (k === "normalize" || k === "mono") window.dispatchEvent(new CustomEvent("audio-prefs-changed", { detail: next }));
    window.dispatchEvent(new CustomEvent("profile-toggles-changed", { detail: next }));
  };
  const shape = artworkShapePref.use();

  return (
    <div className="space-y-7">
      <section>
        <h3 className="mb-3 text-[17px] font-bold text-foreground">Artwork shape</h3>
        <div className="grid grid-cols-2 gap-2">
          {(["square", "round"] as const).map((s) => (
            <button key={s} onClick={() => { artworkShapePref.set(s); applyArtworkShape(s); }}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${shape === s ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}>
              <span className={`h-5 w-5 bg-current/40 border-2 border-current ${s === "round" ? "rounded-full" : "rounded-[3px]"}`} />
              {s === "square" ? "Square" : "Round"}
            </button>
          ))}
        </div>
      </section>
      {SECTIONS.map((s) => (
        <section key={s.title}>
          <h3 className="mb-3 text-[17px] font-bold text-foreground">{s.title}</h3>
          <div className="space-y-4">
            {s.rows.map((r) =>
              r.to ? (
                <button key={r.key} onClick={() => nav(r.to!)} className="flex w-full items-center justify-between text-left">
                  <span className="text-[15px] text-foreground">{r.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              ) : (
                <div key={r.key} className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[15px] text-foreground">{r.label}</p>
                    {r.desc && <p className="text-[12px] leading-snug text-muted-foreground">{r.desc}</p>}
                  </div>
                  <Switch checked={!!vals[r.key]} onCheckedChange={(v) => set(r.key, v)} />
                </div>
              ),
            )}
          </div>
        </section>
      ))}
    </div>
  );
}
