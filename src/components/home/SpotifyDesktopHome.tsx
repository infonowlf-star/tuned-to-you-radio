import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Instagram, Facebook } from "lucide-react";
import type { Track } from "@/data/mockData";
import type { SectionDescriptor } from "@/services/homeFeedEngine";
import { DesktopFeedRow } from "./DesktopFeedRow";
import { RadioSpotlightCard } from "./RadioSpotlightCard";
import { getChart, getArtistRadio, getLocalChart, getEditorialReleases } from "@/services/deezer";

type Artist = { id: number; name: string; picture: string };
type Album = { id: number; title: string; cover: string; artist: string };

const toTrack = (t: any): Track => ({
  id: `deezer-${t.id}`, title: t.title || t.title_short, artist: t.artist?.name || "Unknown",
  album: t.album?.title || "", artwork: t.album?.cover_big || t.album?.cover_medium || "/placeholder.svg",
  duration: t.duration || 0,
} as Track);

const RADIO_BG = ["hsl(240 80% 82%)", "hsl(330 80% 80%)", "hsl(330 75% 78%)", "hsl(45 95% 72%)", "hsl(210 70% 72%)", "hsl(150 55% 65%)"];
const CHARTS = [
  { title: "Top Songs Global", sub: "Your weekly update of the most played tracks", bg: "linear-gradient(160deg,hsl(270 55% 40%),hsl(270 50% 30%))", weekly: true, country: "" },
  { title: "Top Songs USA", sub: "Your weekly update of the most played tracks", bg: "linear-gradient(160deg,hsl(355 85% 52%),hsl(350 80% 45%))", weekly: true, country: "us" },
  { title: "Top 50", tag: "GLOBAL", sub: "Your daily update of the most played tracks right now", bg: "linear-gradient(180deg,hsl(170 70% 32%),hsl(225 60% 28%))", country: "" },
  { title: "Top 50", tag: "USA", sub: "Your daily update of the most played tracks right now", bg: "linear-gradient(180deg,hsl(330 75% 42%),hsl(355 85% 50%))", country: "us" },
];

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-2xl font-bold tracking-tight text-foreground hover:underline">{title}</h2>
        <span className="text-sm font-bold text-muted-foreground hover:underline">Show all</span>
      </div>
      <div className="no-scrollbar -mx-3 flex gap-0 overflow-x-auto">{children}</div>
    </section>
  );
}

function Card({ img, round, title, sub, onClick, overlay }: { img?: string; round?: boolean; title?: string; sub: string; onClick: () => void; overlay?: React.ReactNode }) {
  return (
    <button onClick={onClick} className="group w-[180px] shrink-0 rounded-md p-3 text-left transition-colors hover:bg-muted/60">
      <div className="relative mb-3 aspect-square w-full">
        {overlay ?? <img src={img || "/placeholder.svg"} alt="" loading="lazy" className={`h-full w-full object-cover shadow-lg ${round ? "rounded-full" : "rounded-md"}`} />}
        <span className="absolute bottom-2 right-2 flex h-12 w-12 translate-y-2 items-center justify-center rounded-full bg-primary text-primary-foreground opacity-0 shadow-xl transition-all group-hover:translate-y-0 group-hover:opacity-100">
          <Play className="ml-0.5 h-5 w-5" fill="currentColor" />
        </span>
      </div>
      {title && <p className="line-clamp-2 text-[15px] font-medium text-foreground">{title}</p>}
      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{sub}</p>
    </button>
  );
}

export function SpotifyDesktopHome({ onPlay, sections = [] }: { onPlay: (t: Track, list: Track[]) => void; sections?: SectionDescriptor[] }) {
  const navigate = useNavigate();
  const [raw, setRaw] = useState<any[]>([]);
  const [rel, setRel] = useState<Album[]>([]);
  useEffect(() => {
    getChart(50).then(setRaw).catch(() => setRaw([]));
    getEditorialReleases(20).then((d: any[]) => setRel(d.map((a) => ({ id: a.id, title: a.title, cover: a.cover_big || a.cover_medium, artist: a.artist?.name || "" })))).catch(() => {});
  }, []);

  const tracks = raw.map(toTrack);
  const artists: Artist[] = []; const albums: Album[] = [];
  raw.forEach((t) => {
    if (t.artist && !artists.some((a) => a.id === t.artist.id)) artists.push({ id: t.artist.id, name: t.artist.name, picture: t.artist.picture_big || t.artist.picture_medium });
    if (t.album && !albums.some((a) => a.id === t.album.id)) albums.push({ id: t.album.id, title: t.album.title, cover: t.album.cover_big || t.album.cover_medium, artist: t.artist?.name });
  });

  const playRadio = async (a: Artist) => {
    const list = (await getArtistRadio(a.id, 25).catch(() => [])).map(toTrack);
    if (list[0]) onPlay(list[0], list);
  };
  const playChart = async (country: string) => {
    const list = (country ? await getLocalChart(country, 50).catch(() => []) : raw).map(toTrack);
    if (list[0]) onPlay(list[0], list);
  };

  return (
    <div className="px-8 pt-6">
      {sections.slice(0, 3).map((sec) => <DesktopFeedRow key={sec.id} section={sec} onPlay={onPlay} />)}
      <div className="mb-10 grid grid-cols-2 gap-6 xl:grid-cols-3"><RadioSpotlightCard index={1} onPlay={onPlay} /><RadioSpotlightCard index={0} onPlay={onPlay} /><div className="hidden xl:block"><RadioSpotlightCard index={3} onPlay={onPlay} /></div></div>
      <Row title="Popular radio">
        {artists.slice(0, 10).map((a, i) => {
          const others = artists.filter((x) => x.id !== a.id).slice(i % 5, (i % 5) + 2);
          return (
            <Card key={a.id} sub={`With ${others.map((o) => o.name).join(", ")} and more`} onClick={() => playRadio(a)}
              overlay={
                <div className="relative h-full w-full overflow-hidden rounded-md shadow-lg" style={{ background: RADIO_BG[i % RADIO_BG.length] }}>
                  <span className="absolute right-2 top-2 text-[10px] font-extrabold tracking-widest text-background">RADIO</span>
                  <div className="absolute inset-x-0 top-[22%] flex items-center justify-center">
                    {others[0] && <img src={others[0].picture} alt="" className="-mr-4 h-14 w-14 rounded-full object-cover" />}
                    <img src={a.picture} alt="" className="relative z-10 h-20 w-20 rounded-full object-cover ring-2 ring-background/30" />
                    {others[1] && <img src={others[1].picture} alt="" className="-ml-4 h-14 w-14 rounded-full object-cover" />}
                  </div>
                  <span className="absolute bottom-2 left-2 right-2 truncate text-lg font-extrabold text-background">{a.name}</span>
                </div>
              } />
          );
        })}
      </Row>
      {sections.slice(3, 6).map((sec) => <DesktopFeedRow key={sec.id} section={sec} onPlay={onPlay} />)}
      <Row title="Featured Charts">
        {CHARTS.map((c, i) => (
          <Card key={i} sub={c.sub} onClick={() => playChart(c.country)}
            overlay={
              <div className="relative flex h-full w-full flex-col overflow-hidden rounded-md p-3 text-foreground shadow-lg" style={{ background: c.bg }}>
                {c.tag ? (
                  <div className="m-auto text-center">
                    <p className="text-2xl font-extrabold">{c.title}</p>
                    <span className="mx-auto my-2 block h-px w-16 bg-foreground/40" />
                    <p className="text-[9px] font-bold tracking-[0.2em]">{c.tag}</p>
                  </div>
                ) : (
                  <>
                    <p className="text-2xl font-extrabold leading-tight">{c.title.split(" ").map((w) => <span key={w} className="block">{w}</span>)}</p>
                    <span className="mt-auto text-[10px] font-bold">↗ Weekly Music Charts</span>
                  </>
                )}
              </div>
            } />
        ))}
      </Row>
      {sections.slice(6).map((sec) => <DesktopFeedRow key={sec.id} section={sec} onPlay={onPlay} />)}
      <SpotifyDesktopFooter />
    </div>
  );
}

const FOOT: [string, string[]][] = [
  ["Company", ["About", "Jobs", "For the Record"]],
  ["Communities", ["For Artists", "Developers", "Advertising", "Investors", "Vendors"]],
  ["Useful links", ["Support", "Free Mobile App", "Popular by Country", "Import your music"]],
  ["Plans", ["Premium Individual", "Premium Duo", "Premium Family", "Premium Student", "Free"]],
];

export function SpotifyDesktopFooter() {
  return (
    <footer className="mt-16 border-t border-border/60 pb-10 pt-10">
      <div className="flex justify-between gap-8">
        <div className="grid flex-1 grid-cols-4 gap-6">
          {FOOT.map(([h, links]) => (
            <div key={h}>
              <p className="mb-2 text-[15px] font-bold text-foreground">{h}</p>
              {links.map((l) => <p key={l} className="py-1 text-[15px] text-muted-foreground hover:text-foreground hover:underline">{l}</p>)}
            </div>
          ))}
        </div>
        <div className="flex gap-4">
          {[Instagram, Facebook].map((I, i) => (
            <span key={i} className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/70"><I className="h-4 w-4" /></span>
          ))}
        </div>
      </div>
      <div className="mt-10 border-t border-border/60 pt-8 text-right text-sm text-muted-foreground">© {new Date().getFullYear()} Echo Tunes</div>
    </footer>
  );
}
