import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { DEFAULT_FX, getFx, setFx, subscribeFx, type FxSettings } from "@/lib/audioFx";
import { cn } from "@/lib/utils";

export function useFx() {
  const [fx, set] = useState<FxSettings>(getFx());
  useEffect(() => subscribeFx(set), []);
  return fx;
}

const BOOSTS = [1, 1.5, 2, 3, 5];

export function AudioFxPanel({ className }: { className?: string }) {
  const fx = useFx();
  const row = (label: string, value: string, el: React.ReactNode) => (
    <div className="space-y-2">
      <div className="flex justify-between text-[12px]"><span className="font-semibold text-foreground">{label}</span><span className="text-primary">{value}</span></div>
      {el}
    </div>
  );
  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-bold text-foreground">Volume booster & FX</p>
        <button onClick={() => setFx(DEFAULT_FX)} aria-label="Reset effects" className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"><RotateCcw className="h-4 w-4" /></button>
      </div>
      {row("Volume boost", `${Math.round(fx.boost * 100)}%`, <>
        <Slider value={[fx.boost]} min={1} max={5} step={0.05} onValueChange={([v]) => setFx({ boost: v })} />
        <div className="flex gap-1.5">
          {BOOSTS.map((b) => (
            <button key={b} onClick={() => setFx({ boost: b })} className={cn("flex-1 rounded-full py-1 text-[11px] font-semibold transition-colors", fx.boost === b ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground hover:bg-muted")}>{b}x</button>
          ))}
        </div>
      </>)}
      {row("Bass boost", `+${fx.bass} dB`, <Slider value={[fx.bass]} min={0} max={20} step={1} onValueChange={([v]) => setFx({ bass: v })} />)}
      {row("Voice boost", `+${fx.voice} dB`, <Slider value={[fx.voice]} min={0} max={15} step={1} onValueChange={([v]) => setFx({ voice: v })} />)}
      {row("Pitch", `${fx.pitch > 0 ? "+" : ""}${fx.pitch} st`, <Slider value={[fx.pitch]} min={-12} max={12} step={1} onValueChange={([v]) => setFx({ pitch: v })} />)}
      <p className="text-[10px] text-muted-foreground">Very high boost can be loud — protect your ears and speakers.</p>
    </div>
  );
}
