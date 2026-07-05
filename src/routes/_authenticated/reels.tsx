import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { analyzeReel, type ReelResult } from "@/lib/reels.functions";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";
import { downloadFile } from "@/lib/ics";
import {
  Upload, Film, Loader2, X, Copy, Check, Sparkles, Wand2,
  Music2, Type, Captions, Scissors, Zap, Download, Hash, FileText,
} from "lucide-react";

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 10;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/reels")({
  head: () => ({ meta: [{ title: "Reel Studio — CaptionCraft AI" }] }),
  component: () => <AppShell><ReelStudio /></AppShell>,
});

type Item = { file: File; preview: string };

function ReelStudio() {
  const [items, setItems] = useState<Item[]>([]);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ReelResult | null>(null);
  const analyzeFn = useServerFn(analyzeReel);

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    if (rejected.length) toast.error(rejected[0]?.errors?.[0]?.message ?? "File rejected");
    const next = accepted.slice(0, MAX_FILES - items.length).map((f) => ({
      file: f, preview: URL.createObjectURL(f),
    }));
    setItems((p) => [...p, ...next].slice(0, MAX_FILES));
    setResult(null);
  }, [items.length]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPT, maxSize: MAX_BYTES, multiple: true,
  });

  const removeAt = (i: number) => {
    setItems((p) => {
      URL.revokeObjectURL(p[i].preview);
      return p.filter((_, idx) => idx !== i);
    });
  };

  const reset = () => {
    items.forEach((i) => URL.revokeObjectURL(i.preview));
    setItems([]); setResult(null); setProgress(0);
  };

  const mut = useMutation({
    mutationFn: async () => {
      if (!items.length) throw new Error("Add at least one frame");
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) throw new Error("Please sign in again");

      setProgress(5);
      const paths: string[] = [];
      const tick = setInterval(() => setProgress((p) => Math.min(70, p + 4)), 220);
      try {
        for (const it of items) {
          const ext = (it.file.name.split(".").pop() || "jpg").toLowerCase();
          const path = `${uid}/${crypto.randomUUID()}.${ext}`;
          const { error } = await supabase.storage.from("uploads").upload(path, it.file, {
            contentType: it.file.type, upsert: false,
          });
          if (error) throw error;
          paths.push(path);
        }
      } finally { clearInterval(tick); }

      setProgress(85);
      const res = await analyzeFn({ data: { storage_paths: paths } });
      setProgress(100);
      return res.result;
    },
    onSuccess: (r) => {
      setResult(r); toast.success("Reel plan ready 🎬");
      setTimeout(() => setProgress(0), 800);
    },
    onError: (e) => { toast.error((e as Error).message); setProgress(0); },
  });

  const downloadJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "reel-plan.json"; a.click();
    URL.revokeObjectURL(url);
  };

  const downloadDoc = () => {
    if (!result) return;
    downloadFile(`reel-${slug(result.reel.title)}.md`, buildReelDoc(result), "text/markdown");
    toast.success("Reel document downloaded");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="space-y-4">
        <div className="glass-strong rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Film className="size-5" />
            <h2 className="text-lg font-semibold">Build a viral reel plan</h2>
          </div>

          <div
            {...getRootProps()}
            className={`group relative grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
              isDragActive ? "border-[oklch(0.72_0.21_310)] bg-white/5" : "border-border hover:border-white/30 hover:bg-white/[0.03]"
            }`}
          >
            <input {...getInputProps()} />
            <div className="grid size-12 place-items-center rounded-full bg-grad-brand/20 ring-1 ring-white/10">
              <Upload className="size-5" />
            </div>
            <p className="mt-3 text-sm font-medium">Drop scene frames (up to 10)</p>
            <p className="mt-1 text-xs text-muted-foreground">JPG · PNG · WEBP · 10MB each · ordered as scenes</p>
          </div>

          {items.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {items.map((it, i) => (
                <div key={i} className="relative aspect-square overflow-hidden rounded-lg">
                  <img src={it.preview} alt="" className="size-full object-cover" />
                  <div className="absolute left-1 top-1 grid size-5 place-items-center rounded-full bg-black/70 text-[10px] font-semibold">{i + 1}</div>
                  <button
                    onClick={() => removeAt(i)}
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-0.5"
                    aria-label="Remove"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {progress > 0 && (
            <div className="mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <motion.div className="h-full bg-grad-brand" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {progress < 80 ? "Uploading frames…" : progress < 100 ? "Directing your reel…" : "Done"}
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <button
              onClick={() => mut.mutate()}
              disabled={!items.length || mut.isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
            >
              {mut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
              Generate reel plan
            </button>
            {items.length > 0 && (
              <button onClick={reset} className="rounded-full border border-border px-4 text-sm hover:bg-white/5">Clear</button>
            )}
          </div>
        </div>
      </div>

      <div className="min-h-[60vh]">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="glass grid h-full min-h-[60vh] place-items-center rounded-2xl p-10 text-center">
              <div>
                <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-grad-brand/15 ring-1 ring-white/10">
                  <Film className="size-7 text-foreground/80" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">Your reel blueprint appears here</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Upload scene frames in order — get a hook, scene order, transitions, overlays, subtitles, music, effects, and platform-optimized publishing tips.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="r" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }} className="space-y-6">
              <Hero r={result} onDownload={downloadJson} onDownloadDoc={downloadDoc} />
              {result.scores && <Scores s={result.scores} />}
              <Analysis a={result.analysis} />
              <SceneOrder list={result.reel.best_scene_order} />
              {result.voiceover_script && <Voiceover text={result.voiceover_script} />}
              {result.subtitle_flow && result.subtitle_flow.length > 0 && <SubtitleFlow list={result.subtitle_flow} />}
              <Transitions list={result.reel.transitions} />
              <TwoCol>
                <Overlays list={result.reel.text_overlays} />
                <Subs list={result.reel.subtitles} />
              </TwoCol>
              <MusicList list={result.reel.music} />
              <Effects e={result.effects} />
              <Timeline list={result.editing_instructions} />
              <Platforms p={result.platform_optimizations} />
              <Retention list={result.retention_strategy} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Hero({ r, onDownload, onDownloadDoc }: { r: ReelResult; onDownload: () => void; onDownloadDoc: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(buildReelDoc(r));
    setCopied(true); setTimeout(() => setCopied(false), 1200);
  };
  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-grad-brand/20 blur-3xl" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Reel concept</div>
          <h2 className="mt-1 text-2xl font-semibold text-gradient">{r.reel.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{r.reel.concept}</p>
          <div className="mt-3 inline-flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-white/5 px-2.5 py-1">⏱ {r.reel.recommended_duration_seconds}s</span>
            <span className="rounded-full bg-grad-brand/20 px-2.5 py-1">🔥 Viral {r.reel.viral_potential_score}</span>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          <button onClick={copy} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1.5 text-xs hover:bg-white/5" title="Copy reel document">
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} Copy doc
          </button>
          <button onClick={onDownloadDoc} className="inline-flex items-center gap-1 rounded-full bg-grad-brand px-2.5 py-1.5 text-xs font-semibold text-white shadow-glow" title="Download as Markdown">
            <FileText className="size-3.5" /> .md
          </button>
          <button onClick={onDownload} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1.5 text-xs hover:bg-white/5" title="Download JSON">
            <Download className="size-3.5" /> JSON
          </button>
          <VaultSaveButton kind="reel" title={r.reel.title} payload={r} tiny />
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-amber-300/30 bg-amber-300/[0.04] p-3">
        <div className="text-[10px] uppercase tracking-widest text-amber-200/80">Hook · first 3 seconds</div>
        <p className="mt-1 text-sm">{r.reel.hook}</p>
      </div>
    </div>
  );
}

function slug(s: string): string {
  return (s || "reel").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);
}

function buildReelDoc(r: ReelResult): string {
  const L: string[] = [];
  L.push(`# ${r.reel.title}`, "");
  L.push(`> ${r.reel.concept}`, "");
  L.push(`**Duration:** ${r.reel.recommended_duration_seconds}s  •  **Viral score:** ${r.reel.viral_potential_score}/100`, "");
  L.push(`## Hook (first 3s)`, r.reel.hook, "");
  if (r.voiceover_script) { L.push(`## Voiceover script`, r.voiceover_script, ""); }
  if (r.reel.best_scene_order?.length) {
    L.push(`## Scene order`);
    r.reel.best_scene_order.forEach((s) => L.push(`${s.order}. **${s.scene}** — ${s.reason}`));
    L.push("");
  }
  if (r.reel.transitions?.length) {
    L.push(`## Transitions`);
    r.reel.transitions.forEach((t) => L.push(`- ${t.between} → *${t.type}* — ${t.why}`));
    L.push("");
  }
  if (r.reel.text_overlays?.length) {
    L.push(`## Text overlays`);
    r.reel.text_overlays.forEach((o) => L.push(`- \`${o.timestamp}\` (${o.style}) — ${o.text}`));
    L.push("");
  }
  if (r.reel.subtitles?.length) {
    L.push(`## Subtitles`);
    r.reel.subtitles.forEach((s) => L.push(`- \`${s.timestamp}\` — ${s.line}`));
    L.push("");
  }
  if (r.subtitle_flow?.length) {
    L.push(`## Subtitle flow`);
    r.subtitle_flow.forEach((s) => L.push(`- \`${s.time}\` — ${s.line}${s.highlight?.length ? `  _[highlight: ${s.highlight.join(", ")}]_` : ""}`));
    L.push("");
  }
  if (r.editing_instructions?.length) {
    L.push(`## Editing timeline`);
    r.editing_instructions.forEach((s) => L.push(`- \`${s.timestamp}\` — ${s.action}`));
    L.push("");
  }
  if (r.reel.music?.length) {
    L.push(`## Music`);
    r.reel.music.forEach((m) => L.push(`- **${m.song_name}** — ${m.artist} (${m.segment}) — ${m.why}`));
    L.push("");
  }
  if (r.retention_strategy?.length) {
    L.push(`## Retention strategy`);
    r.retention_strategy.forEach((s) => L.push(`- ${s}`));
    L.push("");
  }
  L.push("---", "_Generated by CapshonCraft AI Content Studio_");
  return L.join("\n");
}

function Analysis({ a }: { a: ReelResult["analysis"] }) {
  return (
    <Card title="Footage analysis" icon={<Sparkles className="size-4" />}>
      <div className="grid gap-3 md:grid-cols-2 text-xs">
        <Field label="Subject focus" value={a.subject_focus} />
        <Field label="Visual quality" value={a.visual_quality} />
        <Field label="Story flow" value={a.story_flow} />
        <Tags label="Emotional peaks" items={a.emotional_peaks} />
        <Tags label="Key moments" items={a.key_moments} />
        <Tags label="Scene changes" items={a.scene_changes} />
      </div>
    </Card>
  );
}

function SceneOrder({ list }: { list: ReelResult["reel"]["best_scene_order"] }) {
  if (!list?.length) return null;
  return (
    <Card title="Best scene order" icon={<Scissors className="size-4" />}>
      <ol className="grid gap-2">
        {list.map((s) => (
          <li key={s.order} className="flex gap-3 rounded-xl border border-border bg-white/[0.02] p-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-full bg-grad-brand/20 text-xs font-semibold">{s.order}</div>
            <div className="min-w-0">
              <div className="text-sm font-medium">{s.scene}</div>
              <p className="text-xs text-muted-foreground">{s.reason}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Transitions({ list }: { list: ReelResult["reel"]["transitions"] }) {
  if (!list?.length) return null;
  return (
    <Card title="Transitions" icon={<Zap className="size-4" />}>
      <div className="grid gap-2 md:grid-cols-2">
        {list.map((t, i) => (
          <div key={i} className="rounded-xl border border-border bg-white/[0.02] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{t.between}</span>
              <span className="rounded-full bg-grad-brand/20 px-2 py-0.5">{t.type}</span>
            </div>
            <p className="mt-1 text-muted-foreground">{t.why}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Overlays({ list }: { list: ReelResult["reel"]["text_overlays"] }) {
  return (
    <Card title="Text overlays" icon={<Type className="size-4" />}>
      <ul className="grid gap-2">
        {list?.map((o, i) => (
          <li key={i} className="rounded-xl border border-border bg-white/[0.02] p-3 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground"><span className="font-mono">{o.timestamp}</span> · <span>{o.style}</span></div>
            <div className="mt-1 text-sm">{o.text}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Subs({ list }: { list: ReelResult["reel"]["subtitles"] }) {
  return (
    <Card title="Subtitles" icon={<Captions className="size-4" />}>
      <ul className="grid gap-2">
        {list?.map((s, i) => (
          <li key={i} className="rounded-xl border border-border bg-white/[0.02] p-3 text-xs">
            <div className="font-mono text-muted-foreground">{s.timestamp}</div>
            <div className="mt-1 text-sm">{s.line}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function MusicList({ list }: { list: ReelResult["reel"]["music"] }) {
  if (!list?.length) return null;
  return (
    <Card title="Music recommendations" icon={<Music2 className="size-4" />}>
      <div className="grid gap-2 md:grid-cols-2">
        {list.map((m, i) => {
          const q = encodeURIComponent(`${m.song_name} ${m.artist}`);
          return (
            <div key={i} className="rounded-xl border border-border bg-white/[0.02] p-3">
              <div className="flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{m.song_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{m.artist}</div>
                </div>
                <span className="shrink-0 rounded-full bg-grad-brand/20 px-2 py-0.5 text-[10px]">{m.segment}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{m.why}</p>
              <div className="mt-2 flex gap-1.5">
                <a href={`https://open.spotify.com/search/${q}`} target="_blank" rel="noreferrer" className="rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">Spotify</a>
                <a href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noreferrer" className="rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">YouTube</a>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Effects({ e }: { e: ReelResult["effects"] }) {
  const groups: { key: keyof ReelResult["effects"]; label: string; emoji: string }[] = [
    { key: "zoom", label: "Zoom", emoji: "🔍" },
    { key: "slow_motion", label: "Slow motion", emoji: "🐢" },
    { key: "speed_ramp", label: "Speed ramp", emoji: "⚡" },
    { key: "beat_sync", label: "Beat sync", emoji: "🥁" },
    { key: "cinematic", label: "Cinematic", emoji: "🎬" },
  ];
  return (
    <Card title="Effects" icon={<Zap className="size-4" />}>
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g.key} className="rounded-xl border border-border bg-white/[0.02] p-3">
            <div className="mb-2 text-xs font-semibold">{g.emoji} {g.label}</div>
            <ul className="space-y-1.5">
              {e?.[g.key]?.length ? e[g.key].map((x, i) => (
                <li key={i} className="text-xs">
                  <span className="mr-2 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">{x.timestamp}</span>
                  {x.note}
                </li>
              )) : <li className="text-xs text-muted-foreground">—</li>}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Timeline({ list }: { list: ReelResult["editing_instructions"] }) {
  if (!list?.length) return null;
  return (
    <Card title="Editing timeline" icon={<Scissors className="size-4" />}>
      <ul className="grid gap-1.5">
        {list.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-lg border border-border bg-white/[0.02] p-2 text-xs">
            <span className="font-mono text-muted-foreground">{s.timestamp}</span>
            <span>{s.action}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Platforms({ p }: { p: ReelResult["platform_optimizations"] }) {
  const items: { key: keyof ReelResult["platform_optimizations"]; label: string; emoji: string }[] = [
    { key: "instagram_reels", label: "Instagram Reels", emoji: "📸" },
    { key: "tiktok", label: "TikTok", emoji: "🎵" },
    { key: "youtube_shorts", label: "YouTube Shorts", emoji: "▶️" },
  ];
  return (
    <Card title="Platform optimizations" icon={<Hash className="size-4" />}>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map((it) => {
          const v: any = p?.[it.key];
          if (!v) return null;
          const tags: string[] = v.hashtags ?? v.tags ?? [];
          return (
            <div key={it.key} className="rounded-xl border border-border bg-white/[0.02] p-3">
              <div className="mb-1 text-sm font-semibold">{it.emoji} {it.label}</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{v.duration_seconds}s · {v.aspect_ratio}</div>
              <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-muted-foreground">
                {v.tips?.map((t: string, i: number) => <li key={i}>{t}</li>)}
              </ul>
              <div className="mt-2 flex flex-wrap gap-1">
                {tags.map((h, i) => <span key={i} className="rounded-full bg-white/5 px-2 py-0.5 text-[10px]">{h}</span>)}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Retention({ list }: { list: string[] }) {
  if (!list?.length) return null;
  return (
    <Card title="Retention strategy" icon={<Sparkles className="size-4" />}>
      <ul className="grid gap-1.5 text-sm">
        {list.map((s, i) => <li key={i} className="rounded-lg border border-border bg-white/[0.02] p-2.5">{s}</li>)}
      </ul>
    </Card>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      </div>
      {children}
    </div>
  );
}

function TwoCol({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-6 md:grid-cols-2">{children}</div>;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{value}</div>
    </div>
  );
}

function Tags({ label, items }: { label: string; items: string[] }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items?.map((t, i) => (
          <span key={i} className="rounded-full border border-border bg-white/5 px-2.5 py-0.5 text-xs">{t}</span>
        ))}
      </div>
    </div>
  );
}

function Scores({ s }: { s: NonNullable<ReelResult["scores"]> }) {
  const items = [
    { k: "viral_potential",      label: "Viral potential",      color: "from-fuchsia-500 to-purple-500" },
    { k: "watch_time_potential", label: "Watch time potential", color: "from-sky-500 to-cyan-400" },
    { k: "shareability",         label: "Shareability",         color: "from-emerald-500 to-teal-400" },
  ] as const;
  return (
    <div className="glass-strong rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Reel scores</h3>
      <div className="grid gap-3 md:grid-cols-3">
        {items.map((it) => {
          const v = (s as any)[it.k] as number;
          return (
            <div key={it.k}>
              <div className="mb-1 flex justify-between text-xs"><span>{it.label}</span><span className="text-muted-foreground">{v}/100</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-white/5">
                <motion.div initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.7, ease: "easeOut" }}
                  className={`h-full bg-gradient-to-r ${it.color}`} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Voiceover({ text }: { text: string }) {
  const [c, setC] = useState(false);
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Voiceover script</h3>
        <button onClick={async () => { await navigator.clipboard.writeText(text); setC(true); toast.success("Copied"); setTimeout(() => setC(false), 1200); }}
          className="rounded-full border border-border p-2 hover:bg-white/5">
          {c ? <Check className="size-4" /> : <Copy className="size-4" />}
        </button>
      </div>
      <p className="whitespace-pre-line text-sm leading-relaxed">{text}</p>
    </div>
  );
}

function SubtitleFlow({ list }: { list: NonNullable<ReelResult["subtitle_flow"]> }) {
  return (
    <Card title="Subtitle flow" icon={<Captions className="size-4" />}>
      <ul className="grid gap-2">
        {list.map((s, i) => (
          <li key={i} className="rounded-xl border border-border bg-white/[0.02] p-3 text-xs">
            <div className="font-mono text-muted-foreground">{s.time}</div>
            <div className="mt-1 text-sm">
              {s.line.split(/\s+/).map((w, j) => {
                const isHi = (s.highlight || []).some((kw) => kw.toLowerCase() === w.replace(/[^a-z0-9]/gi, "").toLowerCase());
                return isHi
                  ? <span key={j} className="mx-0.5 rounded bg-grad-brand/30 px-1 py-0.5 font-semibold">{w}</span>
                  : <span key={j}> {w}</span>;
              })}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
