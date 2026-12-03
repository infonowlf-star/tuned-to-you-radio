import { cardStylePref, applyCardStyle } from "@/hooks/useUiPrefs";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { WifiOff, Play, Pause } from "lucide-react";
import type { Track } from "@/data/mockData";
import { usePlayer } from "@/context/PlayerContext";
import { useOnboardingPrefs } from "@/hooks/useOnboardingPrefs";
import { useListeningHistory } from "@/hooks/useListeningHistory";
import { useOfflineDetection } from "@/hooks/useOfflineDetection";
import { buildFeed, type SectionDescriptor } from "@/services/homeFeedEngine";
import { HomeSectionRow } from "@/components/home/HomeSectionRow";
import { QuickAccessGrid } from "@/components/home/QuickAccessGrid";
import { recordTasteEvent } from "@/services/tasteEvents";
import { AppLogo } from "@/components/brand/AppLogo";
import { HomeFilterPills, type HomeFilter } from "@/components/home/HomeFilterPills";
import { Button } from "@/components/ui/button";
import { SpotifyDesktopHome } from "@/components/home/SpotifyDesktopHome";
import { StartListening } from "@/components/home/StartListening";
import { PodcastRow } from "@/components/home/PodcastRow";
import { DesktopFeedRow } from "@/components/home/DesktopFeedRow";
import { JumpBackIn } from "@/components/discover/JumpBackIn";

import { supabase } from "@/integrations/supabase/client";

const INITIAL_BATCH = 6;
const BATCH_SIZE = 4;

// Module-level so it survives unmount/remount on navigation.
const persisted: { filter: HomeFilter; visibleCount: number; scrollTop: number } = {
  filter: "all",
  visibleCount: INITIAL_BATCH,
  scrollTop: 0,
};

function useUserSeed(): string {
  const [seed, setSeed] = useState<string>("anon");
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user?.id) setSeed(data.user.id);
    }).catch(() => {});
  }, []);
  return seed;
}

function getDisplayName(): string {
  try {
    const raw = localStorage.getItem("onboarding");
    if (raw) {
      const profile = JSON.parse(raw);
      if (typeof profile?.name === "string" && profile.name.trim()) return profile.name.trim();
    }
  } catch {}
  return "there";
}

export default function Home() {
  const navigate = useNavigate();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const { prefs, loading } = useOnboardingPrefs();
  const { history } = useListeningHistory();
  const { isOffline } = useOfflineDetection();
  const userSeed = useUserSeed();

  const followedArtists = useMemo(() => (prefs?.artists as string[] | undefined) || [], [prefs]);
  const followedGenres = useMemo(
    () => [
      ...((((prefs as any)?.genres as any[] | undefined) || [])),
      ...((((prefs as any)?.subgenres as any[] | undefined) || [])),
    ].map((g, i) => ({
      id: typeof g === "object" ? (g.id ?? i) : i,
      name: typeof g === "object" ? String(g.name ?? g) : String(g),
    })),
    [prefs],
  );
  const followedGenreNames = useMemo(() => followedGenres.map((genre) => genre.name), [followedGenres]);

  const hasPrefs = followedArtists.length > 0 || followedGenres.length > 0;
  // Frozen at mount: playing a song must NOT rebuild the feed (that collapsed
  // every loaded card row back to skeletons).
  const seedRef = useRef<Track | null>(null);
  if (seedRef.current === null && history.length > 0) seedRef.current = history[0];
  const recentSeed = seedRef.current;
  const seedKey = recentSeed ? `${recentSeed.title}|${recentSeed.artist}` : "";

  const sections: SectionDescriptor[] = useMemo(
    () => buildFeed({ followedArtists, followedGenres, recentSeed, country: prefs?.country }, userSeed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [followedArtists, followedGenres, seedKey, userSeed, prefs?.country],
  );

  const [filter, setFilter] = useState<HomeFilter>(persisted.filter);
  const [visibleCount, setVisibleCount] = useState(persisted.visibleCount);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Keep feed depth, filter and scroll offset across navigation so returning
  // to Home restores the exact previous view instead of rebuilding it.
  useEffect(() => {
    persisted.filter = filter;
    persisted.visibleCount = visibleCount;
  }, [filter, visibleCount]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (persisted.scrollTop > 0) el.scrollTop = persisted.scrollTop;
    const onScroll = () => { persisted.scrollTop = el.scrollTop; };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!sentinelRef.current) return;
    let last = 0;
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      const now = Date.now();
      if (now - last < 350) return; // throttle fast flings
      last = now;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setVisibleCount((c) => Math.min(c + BATCH_SIZE, sections.length)));
    }, { rootMargin: "600px 0px" });
    io.observe(sentinelRef.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [sections.length]);

  const handlePlay = useCallback((track: Track, source: Track[]) => {
    // One canonical path: the player owns discovery so a song can never
    // trigger two competing playlist fetches.
    playTrack(track, source);
    recordTasteEvent({ type: "play", title: track.title, artist: track.artist, trackId: track.id }).catch(() => {});
  }, [playTrack]);



  if (isOffline) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-8 pb-24 text-center">
        <WifiOff className="mb-4 h-12 w-12 text-muted-foreground" />
        <h1 className="mb-2 text-xl font-extrabold text-foreground">You're Offline</h1>
        <p className="mb-6 text-sm text-muted-foreground">Listen to your downloaded songs</p>
        <Button onClick={() => navigate("/library")} className="rounded-full px-8 py-3 text-sm font-bold">
          Go to Downloads
        </Button>
      </div>
    );
  }

  if (!hasPrefs && !loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-8 pb-24 text-center">
        <AppLogo className="mb-6 h-20 w-20 rounded-2xl border border-border/60 p-2 shadow-card" />
        <h1 className="mb-2 text-2xl font-extrabold text-foreground">
          Welcome to <span className="text-primary">routenet</span>
        </h1>
        <p className="mb-8 text-sm text-muted-foreground">Tell us what you love and we'll build your feed</p>
        <Button onClick={() => navigate("/onboarding")} className="w-64 rounded-full py-3 text-sm font-bold">
          Get started
        </Button>
      </div>
    );
  }

  const filteredSections = sections.filter((s) => {
    if (filter === "all") return true;
    const isTalk = /podcast|episode|show/i.test(`${s.title} ${s.subtitle ?? ""}`) || s.kind === "videos";
    return filter === "music" ? !isTalk : isTalk;
  });
  const visibleSections = filteredSections.slice(0, visibleCount);

  return (
    <div ref={scrollRef} className="custom-scrollbar relative min-h-screen overflow-y-auto pb-28 lg:min-h-0 lg:pb-8">
      <div aria-hidden className="hidden" style={{ background: "var(--gradient-hero)" }} />
      <div className="hidden px-6 pt-4 lg:block"><h1 className="mb-4 text-3xl font-extrabold tracking-tight text-foreground">{greeting()}</h1><div className="mb-4"><HomeFilterPills value={filter} onChange={setFilter} /></div><QuickAccessGrid /></div>
      <div className="hidden lg:block">
        <div className="px-8 pt-4">
          {sections[0] && <DesktopFeedRow section={sections[0]} onPlay={handlePlay} />}
          <StartListening onPlay={handlePlay} artists={followedArtists} genres={followedGenreNames} />
          {sections[1] && <DesktopFeedRow section={sections[1]} onPlay={handlePlay} />}
          {sections[2] && <DesktopFeedRow section={sections[2]} onPlay={handlePlay} />}
          <JumpBackIn onPlay={handlePlay} />
          {sections[3] && <DesktopFeedRow section={sections[3]} onPlay={handlePlay} />}
        </div>
        <SpotifyDesktopHome sections={sections.slice(4)} onPlay={handlePlay} />
      </div>
      <header className="hidden">
        <div className="px-8 pb-3 pt-5">
          <div className="flex items-center justify-between gap-3">
            <HomeFilterPills value={filter} onChange={setFilter} />
            <CardStyleToggle />
          </div>
        </div>
      </header>

      <main className="relative space-y-7 bg-background px-4 lg:hidden pt-[calc(1.25rem+env(safe-area-inset-top))] lg:space-y-8 lg:bg-transparent lg:px-8 lg:pt-2">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate("/profile")} aria-label="Profile" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[14px] font-bold text-primary-foreground">{getDisplayName().charAt(0).toUpperCase()}</button>
          <div className="min-w-0 flex-1"><HomeFilterPills value={filter} onChange={(v) => { setFilter(v); setVisibleCount(INITIAL_BATCH); }} /></div>
        </div>
        <p className="px-1 text-[13px] font-medium leading-[18px] text-muted-foreground">Daily mixes, artist radios, and new releases curated for your taste.</p>
        <QuickAccessGrid />
        {visibleSections[0] && <HomeSectionRow section={visibleSections[0]} onPlay={handlePlay} />}
        <StartListening onPlay={handlePlay} artists={followedArtists} genres={followedGenreNames} />
        {visibleSections[1] && <HomeSectionRow section={visibleSections[1]} onPlay={handlePlay} />}
        {visibleSections[2] && <HomeSectionRow section={visibleSections[2]} onPlay={handlePlay} />}
        <JumpBackIn onPlay={handlePlay} />
        {visibleSections[3] && <HomeSectionRow section={visibleSections[3]} onPlay={handlePlay} />}
        {visibleSections.slice(4).map((section, i) => (
          <div key={section.id} className="space-y-7">
            <HomeSectionRow section={section} onPlay={handlePlay} />
            {i === 4 && <PodcastRow />}
          </div>
        ))}
        {visibleSections.length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">Nothing here yet — try another filter.</p>
        )}
        {visibleCount < filteredSections.length && (
          <div ref={sentinelRef} className="h-24 w-full" />
        )}
      </main>
    </div>
  );
}


function CardStyleToggle() {
  const style = cardStylePref.use();
  const next = style === "spotify" ? "classic" : "spotify";
  return (
    <button
      onClick={() => { cardStylePref.set(next); applyCardStyle(next); }}
      className="hidden shrink-0 rounded-full bg-muted px-3 lg:inline-flex py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted/70"
      aria-label="Switch card style"
    >
      {style === "spotify" ? "Spotify cards" : "Classic cards"}
    </button>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}
