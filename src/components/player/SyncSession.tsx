import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Smartphone, Laptop, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePlayer } from "@/context/PlayerContext";
import { Button } from "@/components/ui/button";
import { buildPayload, syncChannelName, type SyncPayload, type SyncRole, type SyncScope } from "@/lib/deviceSync";
import { cn } from "@/lib/utils";

const SCOPES: { id: SyncScope; label: string; desc: string }[] = [
  { id: "song", label: "Song & full queue", desc: "Current track, position and every song in the queue" },
  { id: "library", label: "Library", desc: "Liked songs, playlists, follows and history" },
  { id: "account", label: "Full account data", desc: "Login, library, settings and preferences" },
];

/** Live pairing session: shows Connected, lets the user pick what + which direction to sync. */
export function SyncSession({ pin, role, onDone }: { pin: string; role: SyncRole; onDone?: () => void }) {
  const { currentTrack, queue, progress, playTrack, setQueue, seek } = usePlayer();
  const [connected, setConnected] = useState(false);
  const [scopes, setScopes] = useState<SyncScope[]>(["song"]);
  const [dir, setDir] = useState<"phone-desktop" | "desktop-phone">("phone-desktop");
  const [busy, setBusy] = useState(false);
  const chRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const player = useRef({ track: currentTrack, queue, progress });
  player.current = { track: currentTrack, queue, progress };

  const apply = async (p: SyncPayload) => {
    try {
      if (p.access_token && p.refresh_token) await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
      if (p.storage) Object.entries(p.storage).forEach(([k, v]) => localStorage.setItem(k, v));
      if (p.track) {
        const q = p.queue?.length ? p.queue : [p.track];
        playTrack(p.track, q);
        setQueue(q, { mode: "fixed" });
        if ((p.progress ?? 0) > 0.01) setTimeout(() => seek(p.progress!), 1500);
      }
      toast.success(`Synced from your ${p.from}`);
      chRef.current?.send({ type: "broadcast", event: "ack", payload: {} });
      if (p.storage) setTimeout(() => window.location.reload(), 1800);
      onDone?.();
    } catch { toast.error("Sync failed — try again"); }
  };

  useEffect(() => {
    const ch = supabase.channel(syncChannelName(pin));
    chRef.current = ch;
    ch.on("broadcast", { event: "hello" }, ({ payload }) => {
      setConnected(true);
      if ((payload as any).role !== role && !(payload as any).reply) ch.send({ type: "broadcast", event: "hello", payload: { role, reply: true } });
    })
      .on("broadcast", { event: "options" }, ({ payload }) => { setScopes((payload as any).scopes); setDir((payload as any).dir); })
      .on("broadcast", { event: "request" }, async ({ payload }) => {
        const p = await buildPayload(role, (payload as any).scopes, player.current);
        ch.send({ type: "broadcast", event: "sync", payload: p });
        toast.success("Sent to your other device");
      })
      .on("broadcast", { event: "sync" }, ({ payload }) => apply(payload as SyncPayload))
      .on("broadcast", { event: "ack" }, () => { setBusy(false); toast.success("Sync complete"); })
      .subscribe((s) => { if (s === "SUBSCRIBED") ch.send({ type: "broadcast", event: "hello", payload: { role } }); });
    return () => { supabase.removeChannel(ch); chRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, role]);

  const toggle = (s: SyncScope) => {
    const next = scopes.includes(s) ? scopes.filter((x) => x !== s) : [...scopes, s];
    setScopes(next);
    chRef.current?.send({ type: "broadcast", event: "options", payload: { scopes: next, dir } });
  };
  const pickDir = (d: typeof dir) => { setDir(d); chRef.current?.send({ type: "broadcast", event: "options", payload: { scopes, dir: d } }); };

  const run = async () => {
    if (!scopes.length) { toast.error("Pick what to sync"); return; }
    setBusy(true);
    const sender: SyncRole = dir === "phone-desktop" ? "phone" : "desktop";
    if (sender === role) {
      const p = await buildPayload(role, scopes, player.current);
      chRef.current?.send({ type: "broadcast", event: "sync", payload: p });
    } else {
      chRef.current?.send({ type: "broadcast", event: "request", payload: { scopes } });
    }
    setTimeout(() => setBusy(false), 6000);
  };

  if (!connected) {
    return (
      <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Waiting for the other device…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 rounded-lg bg-primary/15 px-3 py-2 text-sm font-semibold text-primary">
        <CheckCircle2 className="h-4 w-4" /> Connected
      </div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">What to sync</p>
      {SCOPES.map((s) => (
        <button key={s.id} onClick={() => toggle(s.id)} className={cn("w-full rounded-lg px-3 py-2 text-left transition-colors", scopes.includes(s.id) ? "bg-primary/20" : "bg-secondary")}>
          <p className="text-sm font-semibold">{s.label}</p>
          <p className="text-[11px] text-muted-foreground">{s.desc}</p>
        </button>
      ))}
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Direction</p>
      <div className="grid grid-cols-2 gap-2">
        {(["phone-desktop", "desktop-phone"] as const).map((d) => {
          const [A, B] = d === "phone-desktop" ? [Smartphone, Laptop] : [Laptop, Smartphone];
          return (
            <button key={d} onClick={() => pickDir(d)} className={cn("flex items-center justify-center gap-1.5 rounded-lg py-2.5", dir === d ? "bg-primary text-primary-foreground" : "bg-secondary")}>
              <A className="h-4 w-4" /><ArrowRight className="h-3 w-3" /><B className="h-4 w-4" />
            </button>
          );
        })}
      </div>
      <Button className="w-full" onClick={run} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sync now"}</Button>
    </div>
  );
}
