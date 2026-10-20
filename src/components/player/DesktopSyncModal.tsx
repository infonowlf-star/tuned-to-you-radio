import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePlayer } from "@/context/PlayerContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { newPin, syncChannelName, syncUrl, type SyncPayload } from "@/lib/deviceSync";

/** Desktop: shows a QR + PIN; the phone scans it and hands over login + listening. */
export function DesktopSyncModal() {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState(newPin);
  const { playTrack, setQueue, seek } = usePlayer();

  useEffect(() => {
    const h = () => { setPin(newPin()); setOpen(true); };
    window.addEventListener("open-desktop-sync", h);
    return () => window.removeEventListener("open-desktop-sync", h);
  }, []);

  useEffect(() => {
    if (!open) return;
    const ch = supabase.channel(syncChannelName(pin));
    ch.on("broadcast", { event: "sync" }, async ({ payload }) => {
      const p = payload as SyncPayload;
      try {
        if (p.access_token && p.refresh_token) {
          await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
        }
        if (p.track) {
          const q = p.queue?.length ? p.queue : [p.track];
          playTrack(p.track, q);
          setQueue(q, { mode: "fixed" });
          if (p.progress > 0.01) setTimeout(() => seek(p.progress), 1500);
        }
        toast.success("Synced with your phone");
        setOpen(false);
      } catch {
        toast.error("Sync failed — try again");
      }
    }).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [open, pin, playTrack, setQueue, seek]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Sync with your phone</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">On your phone open Profile → Sync with desktop and scan this code, or type the PIN.</p>
        <div className="mx-auto rounded-xl bg-foreground p-3">
          <QRCodeCanvas value={syncUrl(pin)} size={200} />
        </div>
        <p className="text-center text-2xl font-bold tracking-[0.4em]">{pin}</p>
        <Button variant="secondary" onClick={() => setPin(newPin())}><RefreshCw className="mr-2 h-4 w-4" /> New code</Button>
      </DialogContent>
    </Dialog>
  );
}
