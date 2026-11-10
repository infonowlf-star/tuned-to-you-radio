import { useState } from "react";
import { Download, X, Check, AlertCircle, ChevronDown } from "lucide-react";
import type { DownloadEntry } from "@/context/DownloadModeContext";
import type { Track } from "@/data/mockData";

/** Floating downloads section: tap the pill to see each song's live progress. */
export function DownloadsPanel({
  active,
  dismiss,
}: {
  active: { track: Track; entry: DownloadEntry }[];
  dismiss: (trackId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!active.length) return null;
  const running = active.filter(a => a.entry.status === "downloading");
  const avg = running.length ? Math.round(running.reduce((s, a) => s + a.entry.percent, 0) / running.length) : 100;

  return (
    <div className="fixed right-3 bottom-36 lg:bottom-28 z-[60] w-[min(320px,calc(100vw-24px))]">
      {open && (
        <div className="mb-2 max-h-72 overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-elevated">
          {active.map(({ track, entry }) => (
            <div key={track.id} className="flex items-center gap-2 rounded-lg p-2">
              <img src={track.artwork} alt="" className="h-9 w-9 rounded object-cover bg-muted" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold">{track.title}</p>
                <p className="truncate text-[10px] text-muted-foreground">
                  {entry.status === "failed" ? "Failed" : entry.status === "done" ? "Saved" : `${entry.percent}%`}
                </p>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full transition-all ${entry.status === "failed" ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: `${entry.status === "downloading" ? Math.max(3, entry.percent) : 100}%` }}
                  />
                </div>
              </div>
              {entry.status === "done" && <Check className="h-4 w-4 text-primary" />}
              {entry.status === "failed" && <AlertCircle className="h-4 w-4 text-destructive" />}
              {entry.status !== "downloading" && (
                <button aria-label="Remove" onClick={() => dismiss(track.id)} className="p-1 text-muted-foreground">
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <button
        onClick={() => setOpen(o => !o)}
        className="ml-auto flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold shadow-elevated"
      >
        {open ? <ChevronDown className="h-4 w-4" /> : <Download className="h-4 w-4 text-primary" />}
        {running.length ? `Downloading ${running.length} · ${avg}%` : `Downloads (${active.length})`}
      </button>
    </div>
  );
}
