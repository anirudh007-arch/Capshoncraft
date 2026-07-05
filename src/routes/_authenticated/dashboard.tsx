import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { dashboardStats } from "@/lib/captions.functions";
import { studioStats } from "@/lib/studio.functions";
import { recentEvents } from "@/lib/vault.functions";
import { Image as ImageIcon, Sparkles, Heart, TrendingUp, Music2, Film, Sticker, LayoutGrid, Activity, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CapshonCraft Studio" }] }),
  component: () => <AppShell><Dashboard /></AppShell>,
});

function Dashboard() {
  const fn = useServerFn(dashboardStats);
  const sfn = useServerFn(studioStats);
  const efn = useServerFn(recentEvents);
  const { data, isLoading } = useQuery({ queryKey: ["dashboard"], queryFn: () => fn() });
  const { data: studio, isLoading: sLoad } = useQuery({ queryKey: ["studio-stats"], queryFn: () => sfn() });
  const { data: evs } = useQuery({ queryKey: ["recent-events"], queryFn: () => efn() });

  const gens: any[] = data?.generations ?? [];
  const avgViral = gens.length
    ? Math.round(gens.reduce((s, g) => s + (g.viral_score ?? 0), 0) / gens.length)
    : 0;

  // Emotion counts
  const emotions: Record<string, number> = {};
  gens.forEach((g) => { if (g.emotion) emotions[g.emotion] = (emotions[g.emotion] ?? 0) + 1; });
  const topEmotions = Object.entries(emotions).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Daily activity (last 14 days)
  const days: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days[d.toISOString().slice(0, 10)] = 0;
  }
  gens.forEach((g) => {
    const k = new Date(g.created_at).toISOString().slice(0, 10);
    if (k in days) days[k] += 1;
  });
  const dayEntries = Object.entries(days);
  const maxDay = Math.max(1, ...dayEntries.map(([, v]) => v));

  // Languages
  const langs: Record<string, number> = {};
  gens.forEach((g) => { langs[g.language ?? "en"] = (langs[g.language ?? "en"] ?? 0) + 1; });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Studio Analytics</h1>
        <p className="text-sm text-muted-foreground">Everything you've created across the AI Content Studio.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ImageIcon}  label="Images Processed"  value={data?.total_uploads ?? 0}      loading={isLoading} />
        <StatCard icon={Sparkles}   label="Captions Generated" value={data?.total_generations ?? 0} loading={isLoading} />
        <StatCard icon={Music2}     label="Songs Recommended"  value={studio?.music ?? 0}            loading={sLoad} />
        <StatCard icon={Film}       label="Reels Created"      value={studio?.reels ?? 0}            loading={sLoad} />
        <StatCard icon={Sticker}    label="Stickers Created"   value={studio?.stickers ?? 0}         loading={sLoad} />
        <StatCard icon={LayoutGrid} label="Carousels Built"    value={studio?.carousels ?? 0}        loading={sLoad} />
        <StatCard icon={Heart}      label="Saved"              value={data?.total_saved ?? 0}        loading={isLoading} />
        <StatCard icon={TrendingUp} label="Avg viral"          value={`${avgViral}/100`}             loading={isLoading} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Activity · last 14 days</h3>
          <div className="mt-4 flex h-40 items-end gap-1.5">
            {dayEntries.map(([d, v]) => (
              <div key={d} className="flex-1" title={`${d}: ${v}`}>
                <div
                  className="w-full rounded-t-md bg-grad-brand transition-all"
                  style={{ height: `${(v / maxDay) * 100}%`, minHeight: v ? 6 : 2, opacity: v ? 1 : 0.25 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            <span>{dayEntries[0]?.[0].slice(5)}</span>
            <span>{dayEntries[dayEntries.length - 1]?.[0].slice(5)}</span>
          </div>
        </div>

        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Top emotions detected</h3>
          {topEmotions.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Generate captions to see insights.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {topEmotions.map(([e, c]) => {
                const max = topEmotions[0][1];
                return (
                  <div key={e}>
                    <div className="flex justify-between text-xs"><span>{e}</span><span className="text-muted-foreground">{c}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5">
                      <div className="h-full bg-grad-brand" style={{ width: `${(c / max) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Languages used</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(langs).map(([k, v]) => (
              <span key={k} className="rounded-full border border-border bg-white/5 px-3 py-1 text-xs">
                {k.toUpperCase()} · {v}
              </span>
            ))}
            {Object.keys(langs).length === 0 && <p className="text-sm text-muted-foreground">No data yet.</p>}
          </div>
        </div>

        <ActivityFeed events={evs?.events ?? []} />
      </div>
    </div>
  );
}

const TYPE_FILTERS: { key: string; label: string; matches: (t: string) => boolean }[] = [
  { key: "all",      label: "All",       matches: () => true },
  { key: "captions", label: "Captions",  matches: (t) => t === "generate" || t === "regenerate" },
  { key: "songs",    label: "Songs",     matches: (t) => t === "music_generated" },
  { key: "reels",    label: "Reels",     matches: (t) => t === "reel_created" },
  { key: "stickers", label: "Stickers",  matches: (t) => t === "sticker_created" },
  { key: "carousels",label: "Carousels", matches: (t) => t === "carousel_generated" },
  { key: "memes",    label: "Memes",     matches: (t) => t === "meme_created" },
  { key: "calendar", label: "Calendars", matches: (t) => t === "calendar_generated" },
  { key: "vault",    label: "Vault",     matches: (t) => t === "vault_saved" },
];

const DATE_RANGES: { key: string; label: string; days: number | null }[] = [
  { key: "all", label: "All time", days: null },
  { key: "1",   label: "Today",    days: 1 },
  { key: "7",   label: "7 days",   days: 7 },
  { key: "30",  label: "30 days",  days: 30 },
];

function ActivityFeed({ events }: { events: any[] }) {
  const [type, setType] = useState("all");
  const [range, setRange] = useState("all");
  const [q, setQ] = useState("");

  const filtered = useMemo(() => {
    const tf = TYPE_FILTERS.find((f) => f.key === type) ?? TYPE_FILTERS[0];
    const rf = DATE_RANGES.find((f) => f.key === range) ?? DATE_RANGES[0];
    const cutoff = rf.days ? Date.now() - rf.days * 86_400_000 : 0;
    const needle = q.trim().toLowerCase();
    return events.filter((e) => {
      if (!tf.matches(e.event_type)) return false;
      if (cutoff && new Date(e.created_at).getTime() < cutoff) return false;
      if (needle) {
        const hay = `${prettyEvent(e.event_type)} ${JSON.stringify(e.payload ?? "")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [events, type, range, q]);

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Activity className="size-3.5" /> Recent activity
        </h3>
        <span className="text-[11px] text-muted-foreground">{filtered.length} of {events.length}</span>
      </div>

      <div className="mt-3 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="Search captions, songs, reels, stickers…"
            className="w-full rounded-full border border-border bg-white/5 py-1.5 pl-8 pr-3 text-xs outline-none placeholder:text-muted-foreground focus:border-white/20"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {TYPE_FILTERS.map((f) => (
            <button key={f.key} onClick={() => setType(f.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] ${type === f.key ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"}`}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {DATE_RANGES.map((f) => (
            <button key={f.key} onClick={() => setRange(f.key)}
              className={`rounded-full px-2.5 py-1 text-[11px] ${range === f.key ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"}`}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No matching activity.</p>
      ) : (
        <ul className="mt-3 max-h-80 space-y-1.5 overflow-auto pr-1">
          {filtered.slice(0, 50).map((e: any) => (
            <li key={e.id} className="flex items-center justify-between rounded-lg border border-border bg-white/[0.02] px-3 py-1.5 text-xs">
              <span className="font-medium">{prettyEvent(e.event_type)}</span>
              <span className="text-muted-foreground">{new Date(e.created_at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function prettyEvent(t: string): string {
  const map: Record<string, string> = {
    generate: "✨ Captions generated",
    regenerate: "🔄 Captions regenerated",
    music_generated: "🎵 Music matched",
    reel_created: "🎬 Reel plan built",
    sticker_created: "🎨 Sticker created",
    carousel_generated: "🧩 Carousel built",
    meme_created: "😂 Memes generated",
    calendar_generated: "📅 Content calendar built",
    hashtag_generated: "# Hashtag intel generated",
    repurpose_generated: "♻️ Content repurposed",
    vault_saved: "📦 Saved to vault",
  };
  return map[t] ?? t;
}

function StatCard({ icon: Icon, label, value, loading }: { icon: any; label: string; value: any; loading: boolean }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
        <Icon className="size-3.5" /> {label}
      </div>
      <div className="mt-2 text-3xl font-bold text-gradient">
        {loading ? <span className="inline-block h-7 w-16 animate-shimmer rounded" /> : value}
      </div>
    </div>
  );
}
