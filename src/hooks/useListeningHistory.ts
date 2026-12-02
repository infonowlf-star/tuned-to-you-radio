import { useCallback, useEffect, useState } from "react";
import type { Track } from "@/data/mockData";

const KEY = "tunestream_listening_history_v1";
const STATS_KEY = "tunestream_listening_stats_v1";
const CAP = 40;
const EVENT = "listening-history-updated";

function read(): Track[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Track[]) : [];
  } catch { return []; }
}

export function getListeningHistory(): Track[] { return read(); }

export function getListeningStats(): Record<string, { plays: number; completed: number; skipped: number }> {
  try { return JSON.parse(localStorage.getItem(STATS_KEY) || "{}") || {}; } catch { return {}; }
}

export function recordListeningOutcome(track: Track, outcome: "play" | "complete" | "skip") {
  if (!track?.id) return;
  const stats = getListeningStats();
  const current = stats[track.id] || { plays: 0, completed: 0, skipped: 0 };
  if (outcome === "complete") current.completed += 1;
  else if (outcome === "skip") current.skipped += 1;
  else current.plays += 1;
  stats[track.id] = current;
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch {}
}

export function recordListen(track: Track) {
  if (!track?.id) return;
  const list = read().filter((t) => t.id !== track.id);
  list.unshift(track);
  const trimmed = list.slice(0, CAP);
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

/** Live listening-history hook — reflects updates across the app. */
export function useListeningHistory() {
  const [history, setHistory] = useState<Track[]>(() => read());

  useEffect(() => {
    const refresh = () => setHistory(read());
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const clear = useCallback(() => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { history, clear, recordListen };
}
