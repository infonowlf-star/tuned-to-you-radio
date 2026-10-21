import { useEffect, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { newPin, syncUrl } from "@/lib/deviceSync";
import { SyncSession } from "./SyncSession";

/** Desktop: shows a QR + PIN; once the phone joins, both sides pick what & which way to sync. */
export function DesktopSyncModal() {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState(newPin);

  useEffect(() => {
    const h = () => { setPin(newPin()); setOpen(true); };
    window.addEventListener("open-desktop-sync", h);
    return () => window.removeEventListener("open-desktop-sync", h);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[90vh] max-w-sm overflow-y-auto">
        <DialogHeader><DialogTitle>Sync with your phone</DialogTitle></DialogHeader>
        <p className="text-xs text-muted-foreground">On your phone open Profile → Sync devices and scan this code, or type the PIN.</p>
        <div className="mx-auto rounded-xl bg-foreground p-3">
          <QRCodeCanvas value={syncUrl(pin)} size={180} />
        </div>
        <p className="text-center text-2xl font-bold tracking-[0.4em]">{pin}</p>
        <Button variant="secondary" onClick={() => setPin(newPin())}><RefreshCw className="mr-2 h-4 w-4" /> New code</Button>
        {open && <SyncSession key={pin} pin={pin} role="desktop" />}
      </DialogContent>
    </Dialog>
  );
}
