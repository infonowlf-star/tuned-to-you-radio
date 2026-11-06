/**
 * Real audio FX engine (Web Audio API).
 * element -> bass shelf -> voice peak -> boost gain -> limiter -> speakers
 * Elements are only routed through the graph once the user turns an effect
 * on, so default playback stays on the plain (most reliable) path.
 * Pitch uses playbackRate with preservesPitch off, so no graph is needed.
 */
export type FxSettings = { boost: number; bass: number; voice: number; pitch: number };
export const DEFAULT_FX: FxSettings = { boost: 1, bass: 0, voice: 0, pitch: 0 };
const KEY = "routenet_audio_fx";

let settings: FxSettings = (() => {
  try { return { ...DEFAULT_FX, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...DEFAULT_FX }; }
})();

let ctx: AudioContext | null = null;
let input: GainNode | null = null;
let bassF: BiquadFilterNode | null = null;
let voiceF: BiquadFilterNode | null = null;
let boostG: GainNode | null = null;
const routed = new WeakSet<HTMLMediaElement>();
const live = new Set<HTMLMediaElement>();
const listeners = new Set<(s: FxSettings) => void>();

export const getFx = () => settings;
export const subscribeFx = (fn: (s: FxSettings) => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

const needsGraph = (s: FxSettings) => s.boost !== 1 || s.bass !== 0 || s.voice !== 0;

function ensureGraph() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  input = ctx.createGain();
  bassF = ctx.createBiquadFilter(); bassF.type = "lowshelf"; bassF.frequency.value = 90;
  voiceF = ctx.createBiquadFilter(); voiceF.type = "peaking"; voiceF.frequency.value = 2500; voiceF.Q.value = 1.1;
  boostG = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3; limiter.knee.value = 4; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.15;
  input.connect(bassF).connect(voiceF).connect(boostG).connect(limiter).connect(ctx.destination);
  const resume = () => { if (ctx?.state === "suspended") ctx.resume().catch(() => {}); };
  ["pointerdown", "keydown", "touchend"].forEach((e) => window.addEventListener(e, resume, { passive: true }));
  document.addEventListener("visibilitychange", resume);
  applyNodes();
  return ctx;
}

function applyNodes() {
  if (!ctx || !bassF || !voiceF || !boostG) return;
  const t = ctx.currentTime;
  bassF.gain.setTargetAtTime(settings.bass, t, 0.05);
  voiceF.gain.setTargetAtTime(settings.voice, t, 0.05);
  boostG.gain.setTargetAtTime(settings.boost, t, 0.05);
}

function applyPitch(el: HTMLMediaElement) {
  try {
    const rate = Math.pow(2, settings.pitch / 12);
    (el as any).preservesPitch = settings.pitch === 0;
    (el as any).webkitPreservesPitch = settings.pitch === 0;
    el.playbackRate = rate;
    el.defaultPlaybackRate = rate;
  } catch { /* ignore */ }
}

function route(el: HTMLMediaElement) {
  if (routed.has(el)) return;
  const c = ensureGraph();
  if (!c || !input) return;
  try {
    c.createMediaElementSource(el).connect(input);
    routed.add(el);
    if (c.state === "suspended") c.resume().catch(() => {});
  } catch (e) { console.warn("[FX] could not route audio", e); }
}

/** Register a player audio element so effects apply to it. */
export function attachFx(el: HTMLMediaElement) {
  live.add(el);
  el.addEventListener("emptied", () => { if (!el.src) live.delete(el); });
  applyPitch(el);
  el.addEventListener("loadedmetadata", () => applyPitch(el));
  el.addEventListener("play", () => { applyPitch(el); if (ctx?.state === "suspended") ctx.resume().catch(() => {}); });
  if (needsGraph(settings)) route(el);
}

export function setFx(patch: Partial<FxSettings>) {
  settings = { ...settings, ...patch };
  settings.boost = Math.min(5, Math.max(1, settings.boost));
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  if (needsGraph(settings)) live.forEach(route);
  if (ctx?.state === "suspended") ctx.resume().catch(() => {});
  applyNodes();
  live.forEach(applyPitch);
  listeners.forEach((fn) => fn(settings));
}
