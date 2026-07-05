import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2, Wand2, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { getTrends, type TrendsResult } from "@/lib/trends.functions";
import { CopyButton } from "@/components/app/ResultsPanel";

export const Route = createFileRoute("/_authenticated/trends")({
  head: () => ({ meta: [{ title: "Trend Intelligence — CapshonCraft" }] }),
  component: () => <AppShell><TrendsPage /></AppShell>,
});

const PLATFORMS = ["instagram","tiktok","youtube","linkedin","x"] as const;

function TrendsPage() {
  const [niche, setNiche] = useState("solo travel");
  const [platform, setPlatform] = useState<typeof PLATFORMS[number]>("instagram");
  const [r, setR] = useState<TrendsResult | null>(null);
  const fn = useServerFn(getTrends);
  const m = useMutation({
    mutationFn: () => fn({ data: { niche, platform } }),
    onSuccess: (res) => { setR(res.result); toast.success("Trends loaded"); },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-2xl p-5">
        <h1 className="flex items-center gap-2 text-lg font-semibold"><TrendingUp className="size-5" /> Trend Intelligence</h1>
        <p className="mt-1 text-sm text-muted-foreground">Latest topics, hashtags, audio, and formats for your niche.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
          <input value={niche} onChange={(e) => setNiche(e.target.value)}
            placeholder="Niche (e.g. fitness coach, fintech, food blogger)"
            className="rounded-xl border border-border bg-white/5 px-3 py-2 text-sm outline-none" />
          <select value={platform} onChange={(e) => setPlatform(e.target.value as any)}
            className="rounded-xl border border-border bg-white/5 px-3 py-2 text-sm outline-none">
            {PLATFORMS.map((p) => <option key={p} value={p} className="bg-card">{p}</option>)}
          </select>
          <button onClick={() => m.mutate()} disabled={!niche || m.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-grad-brand px-4 py-2 text-sm font-semibold text-white shadow-glow disabled:opacity-50">
            {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />} Get trends
          </button>
        </div>
      </div>

      {r && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 lg:grid-cols-2">
          <Card title="🔥 Topics">
            <ul className="space-y-2 text-sm">
              {r.topics.map((t, i) => (
                <li key={i} className="rounded-xl border border-border bg-white/[0.025] p-3">
                  <div className="font-semibold">{t.title}</div>
                  <p className="text-xs text-muted-foreground">{t.why}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="# Hashtags" action={<CopyButton tiny text={r.hashtags.join(" ")} />}>
            <div className="flex flex-wrap gap-1.5">
              {r.hashtags.map((h, i) => <span key={i} className="rounded-full border border-border bg-white/5 px-2.5 py-1 text-xs">{h}</span>)}
            </div>
          </Card>
          <Card title="🎵 Audio">
            <ul className="space-y-2 text-sm">
              {r.audio.map((a, i) => (
                <li key={i} className="rounded-xl border border-border bg-white/[0.025] p-3">
                  <div className="font-semibold">{a.song}</div>
                  <div className="text-xs text-muted-foreground">{a.artist} · {a.why}</div>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="🎬 Formats">
            <ul className="space-y-2 text-sm">
              {r.formats.map((f, i) => (
                <li key={i} className="rounded-xl border border-border bg-white/[0.025] p-3">
                  <div className="font-semibold">{f.name}</div>
                  <p className="text-xs text-muted-foreground">{f.description}</p>
                </li>
              ))}
            </ul>
          </Card>
        </motion.div>
      )}
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}
