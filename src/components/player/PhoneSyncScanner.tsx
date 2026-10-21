import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { QrCode, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SyncSession } from "./SyncSession";

/** Phone: scan the desktop QR (or type the PIN) to connect, then choose what to sync. */
export function PhoneSyncScanner({ initialPin }: { initialPin?: string | null }) {
  const [scanning, setScanning] = useState(false);
  const [pin, setPin] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const connect = (code: string) => {
    if (!/^\d{6}$/.test(code)) { toast.error("Enter the 6-digit code"); return; }
    setScanning(false);
    setActive(code);
  };

  useEffect(() => { if (initialPin && /^\d{6}$/.test(initialPin)) setActive(initialPin); }, [initialPin]);

  useEffect(() => {
    if (!scanning) return;
    const BD = (window as any).BarcodeDetector;
    if (!BD) { toast.error("Camera scanning isn't supported here — type the PIN"); setScanning(false); return; }
    let stream: MediaStream | null = null; let raf = 0; let stop = false;
    const detector = new BD({ formats: ["qr_code"] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then((s) => {
      stream = s;
      if (!videoRef.current) return;
      videoRef.current.srcObject = s;
      videoRef.current.play();
      const tick = async () => {
        if (stop || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          const raw: string | undefined = codes?.[0]?.rawValue;
          const m = raw?.match(/sync=(\d{6})/) || raw?.match(/^(\d{6})$/);
          if (m) { stop = true; connect(m[1]); return; }
        } catch { /* keep scanning */ }
        raf = requestAnimationFrame(tick);
      };
      tick();
    }).catch(() => { toast.error("Camera permission denied"); setScanning(false); });
    return () => { stop = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <div className="rounded-xl bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <QrCode className="h-5 w-5 text-primary" />
        <h3 className="text-sm font-bold">Sync devices</h3>
        {active && <button onClick={() => setActive(null)} className="ml-auto text-xs text-muted-foreground">Disconnect</button>}
      </div>
      {active ? (
        <SyncSession key={active} pin={active} role="phone" />
      ) : (
        <>
          <p className="mb-3 text-xs text-muted-foreground">On desktop click the QR icon at the top, then scan it here.</p>
          {scanning ? (
            <div className="relative mb-3 overflow-hidden rounded-lg">
              <video ref={videoRef} playsInline muted className="aspect-square w-full object-cover" />
              <button onClick={() => setScanning(false)} aria-label="Stop scanning" className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <Button className="mb-3 w-full" onClick={() => setScanning(true)}><QrCode className="mr-2 h-4 w-4" /> Scan QR code</Button>
          )}
          <div className="flex gap-2">
            <Input inputMode="numeric" maxLength={6} placeholder="6-digit PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} />
            <Button variant="secondary" onClick={() => connect(pin)}>Connect</Button>
          </div>
        </>
      )}
    </div>
  );
}
