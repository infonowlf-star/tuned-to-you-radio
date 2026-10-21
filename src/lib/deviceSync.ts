import { supabase } from "@/integrations/supabase/client";
import type { Track } from "@/data/mockData";

export type SyncScope = "song" | "library" | "account";
export type SyncRole = "phone" | "desktop";

export interface SyncPayload {
  from: SyncRole;
  scopes: SyncScope[];
  access_token?: string;
  refresh_token?: string;
  track?: Track | null;
  queue?: Track[];
  progress?: number;
  storage?: Record<string, string>;
}

export const syncChannelName = (pin: string) => `device-sync-${pin}`;
export function newPin() { return String(Math.floor(100000 + Math.random() * 900000)); }
export function syncUrl(pin: string) { return `${window.location.origin}${window.location.pathname}#/profile?sync=${pin}`; }

/** Snapshot of locally stored library/account data (liked, history, prefs, playlists cache). */
export function localSnapshot(all: boolean): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith("sb-")) continue; // auth tokens are sent separately
    if (!all && !/like|playlist|library|history|follow|saved/i.test(k)) continue;
    const v = localStorage.getItem(k);
    if (v != null && v.length < 200_000) out[k] = v;
  }
  return out;
}

export async function buildPayload(from: SyncRole, scopes: SyncScope[], player: { track: Track | null; queue: Track[]; progress: number }): Promise<SyncPayload> {
  const p: SyncPayload = { from, scopes };
  if (scopes.includes("song")) { p.track = player.track; p.queue = player.queue; p.progress = player.progress; }
  if (scopes.includes("library") || scopes.includes("account")) {
    const { data } = await supabase.auth.getSession();
    if (data.session) { p.access_token = data.session.access_token; p.refresh_token = data.session.refresh_token; }
    p.storage = localSnapshot(scopes.includes("account"));
  }
  return p;
}
