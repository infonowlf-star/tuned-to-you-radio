import { supabase } from "@/integrations/supabase/client";
import type { Track } from "@/data/mockData";

/** Payload the phone sends to the desktop after scanning its QR code. */
export interface SyncPayload {
  access_token?: string;
  refresh_token?: string;
  track: Track | null;
  queue: Track[];
  progress: number;
}

export const syncChannelName = (pin: string) => `device-sync-${pin}`;

export function newPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function syncUrl(pin: string) {
  return `${window.location.origin}${window.location.pathname}#/profile?sync=${pin}`;
}

/** Phone side: push session + listening state to the desktop waiting on `pin`. */
export async function sendSync(pin: string, state: Omit<SyncPayload, "access_token" | "refresh_token">) {
  const { data } = await supabase.auth.getSession();
  const payload: SyncPayload = {
    ...state,
    access_token: data.session?.access_token,
    refresh_token: data.session?.refresh_token,
  };
  const ch = supabase.channel(syncChannelName(pin));
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), 10000);
    ch.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await ch.send({ type: "broadcast", event: "sync", payload });
        clearTimeout(t);
        setTimeout(() => { supabase.removeChannel(ch); resolve(); }, 500);
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        clearTimeout(t);
        reject(new Error(status));
      }
    });
  });
}
