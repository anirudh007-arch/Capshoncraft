import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { analyzeMusic, regenerateMusic, type MusicResult, type Song } from "@/lib/music.functions";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";
import { Upload, Music2, Loader2, X, RefreshCw, Copy, Check, ListMusic, Sparkles, Crown, TrendingUp, Gem } from "lucide-react";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/music")({
  head: () => ({ meta: [{ title: "Music Match — CaptionCraft AI" }] }),
  component: () => <AppShell><MusicMatcher /></AppShell>,
});

function MusicMatcher() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [storagePath, setStoragePath] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<MusicResult | null>(null);

  const analyzeFn = useServerFn(analyzeMusic);
  const regenFn = useServerFn(regenerateMusic);

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    if (rejected.length) {
      toast.error(rejected[0]?.errors?.[0]?.message ?? "File rejected");
      return;
    }
    const f = accepted[0];
    if (!f) return;
    if (f.size > MAX_BYTES) return toast.error("Max file size is 10MB");
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setStoragePath("");
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPT, maxSize: MAX_BYTES, multiple: false,
  });

  const analyzeMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pick an image first");
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) throw new Error("Please sign in again");

      setProgress(10);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const tick = setInterval(() => setProgress((p) => Math.min(70, p + 6)), 220);
      const { error: upErr } = await supabase.storage.from("uploads").upload(path, file, {
        contentType: file.type, upsert: false,
      });
      clearInterval(tick);
      if (upErr) throw upErr;
      setProgress(85);
      const res = await analyzeFn({ data: { storage_path: path } });
      setStoragePath(path);
      setProgress(100);
      return res.result;
    },
    onSuccess: (r) => {
      setResult(r);
      toast.success("Music matches ready 🎶");
      setTimeout(() => setProgress(0), 800);
    },
    onError: (e) => { toast.error((e as Error).message); setProgress(0); },
  });

  const regenMut = useMutation({
    mutationFn: async () => {
      if (!storagePath) throw new Error("Analyze first");
      const res = await regenFn({ data: { storage_path: storagePath } });
      return res.result;
    },
    onSuccess: (r) => { setResult(r); toast.success("Fresh picks ready"); },
    onError: (e) => toast.error((e as Error).message),
  });

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null); setPreview(""); setResult(null); setStoragePath("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="space-y-4">
        <div className="glass-strong rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Music2 className="size-5" />
            <h2 className="text-lg font-semibold">Match music to your image</h2>
          </div>

          {!preview ? (
            <div
              {...getRootProps()}
              className={`group relative grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
                isDragActive ? "border-[oklch(0.72_0.21_310)] bg-white/5" : "border-border hover:border-white/30 hover:bg-white/[0.03]"
              }`}
            >
              <input {...getInputProps()} />
              <div className="grid size-14 place-items-center rounded-full bg-grad-brand/20 ring-1 ring-white/10">
                <Upload className="size-6" />
              </div>
              <p className="mt-4 text-sm font-medium">Drag & drop, or click to browse</p>
              <p className="mt-1 text-xs text-muted-foreground">JPG · PNG · WEBP · up to 10MB</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl">
                <img src={preview} alt="Preview" className="aspect-video w-full object-cover" />
                <button
                  onClick={reset}
                  className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white/90 backdrop-blur hover:bg-black/80"
                  aria-label="Remove"
                >
                  <X className="size-4" />
                </button>
              </div>
              {file && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="truncate">{file.name}</span>
                  <span>{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                </div>
              )}
            </div>
          )}

          {progress > 0 && (
            <div className="mt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                <motion.div
                  className="h-full bg-grad-brand"
                  initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {progress < 80 ? "Uploading…" : progress < 100 ? "Curating songs with vision AI…" : "Done"}
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <button
              onClick={() => analyzeMut.mutate()}
              disabled={!file || analyzeMut.isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
            >
              {analyzeMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <Music2 className="size-4" />}
              Find songs
            </button>
            {result && (
              <button
                onClick={() => regenMut.mutate()}
                disabled={regenMut.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm hover:bg-white/5 disabled:opacity-50"
              >
                {regenMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
              </button>
            )}
          </div>
        </div>

        {result && <AnalysisCard a={result.analysis} />}
        {result && <IntelligenceCard i={result.intelligence} />}
      </div>

      <div className="min-h-[60vh]">
        <AnimatePresence mode="wait">
          {!result ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="glass grid h-full min-h-[60vh] place-items-center rounded-2xl p-10 text-center"
            >
              <div>
                <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-grad-brand/15 ring-1 ring-white/10">
                  <ListMusic className="size-7 text-foreground/80" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">Your perfect soundtrack appears here</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Upload any image to get 40 multilingual song picks, a best overall match, trending hits, hidden gems, caption pairings, and a Spotify playlist.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="r"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-6"
            >
              <BestOverall song={result.best_overall} />
              <SongGroups songs={result.songs} />
              <SpecialList title="Trending Picks" icon={<TrendingUp className="size-4" />} list={result.trending} />
              <SpecialList title="Hidden Gems" icon={<Gem className="size-4" />} list={result.hidden_gems} />
              <CaptionPairings items={result.caption_pairings} />
              <PlaylistCard p={result.playlist} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function AnalysisCard({ a }: { a: MusicResult["analysis"] }) {
  return (
    <div className="glass rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Image analysis</h3>
        <span className="rounded-full bg-grad-brand/20 px-2.5 py-1 text-xs">Energy {a.energy_level}/10</span>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <Field label="Subject" value={a.main_subject} />
        <Field label="Mood" value={a.mood} />
        <Field label="Atmosphere" value={a.atmosphere} />
        <Field label="Aesthetic" value={a.aesthetic} />
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Emotions</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {a.emotions?.map((k, i) => (
            <span key={`${k}-${i}`} className="rounded-full border border-border bg-white/5 px-2.5 py-0.5 text-xs">{k}</span>
          ))}
        </div>
      </div>
      <Field label="Story" value={a.story} />
      <Field label="Cultural context" value={a.cultural_context} />
      <Field label="Color psychology" value={a.color_psychology} />
      <Field label="Audience" value={a.audience} />
      <div>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1.5">Platform fit</div>
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          {(["instagram","tiktok","linkedin","x"] as const).map((p) => (
            <div key={p} className="rounded-lg border border-border bg-white/[0.03] p-2">
              <div className="text-[10px] uppercase text-muted-foreground">{p}</div>
              <div className="text-sm font-semibold text-gradient">{a.platform_suitability?.[p] ?? 0}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IntelligenceCard({ i }: { i: MusicResult["intelligence"] }) {
  const rows: { label: string; value: number }[] = [
    { label: "🎵 Mood Match", value: i.mood_match },
    { label: "🔥 Viral Potential", value: i.viral_potential },
    { label: "✨ Aesthetic Match", value: i.aesthetic_match },
    { label: "🎬 Cinematic Match", value: i.cinematic_match },
    { label: "💖 Emotional Match", value: i.emotional_match },
  ];
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">Music intelligence</h3>
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex items-center justify-between text-xs">
              <span>{r.label}</span><span className="font-semibold">{r.value}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5">
              <div className="h-full bg-grad-brand" style={{ width: `${Math.max(0, Math.min(100, r.value))}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{value}</div>
    </div>
  );
}

const GROUPS: { key: keyof MusicResult["songs"]; label: string; flag: string }[] = [
  { key: "english", label: "English", flag: "🇬🇧" },
  { key: "tamil",   label: "Tamil",   flag: "🇮🇳" },
  { key: "hindi",   label: "Hindi",   flag: "🇮🇳" },
  { key: "punjabi", label: "Punjabi", flag: "🇮🇳" },
];

function BestOverall({ song }: { song: Song }) {
  if (!song) return null;
  return (
    <div className="glass-strong relative overflow-hidden rounded-2xl p-5">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-grad-brand/20 blur-3xl" />
      <div className="mb-2 flex items-center gap-2">
        <Crown className="size-4 text-amber-300" />
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Best overall match</h3>
      </div>
      <SongRow song={song} idx={1} highlight />
    </div>
  );
}

function SongGroups({ songs }: { songs: MusicResult["songs"] }) {
  const [active, setActive] = useState<typeof GROUPS[number]["key"]>("english");
  const list = songs[active] ?? [];
  return (
    <div className="glass-strong rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap gap-1.5">
        {GROUPS.map((g) => (
          <button
            key={g.key}
            onClick={() => setActive(g.key)}
            className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
              active === g.key ? "bg-grad-brand text-white shadow-glow" : "border border-border text-muted-foreground hover:bg-white/5"
            }`}
          >
            {g.flag} {g.label} <span className="opacity-60">· {songs[g.key]?.length ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2">
        {list.map((s, i) => <SongRow key={`${s.song_name}-${i}`} song={s} idx={i + 1} />)}
        {!list.length && <p className="text-sm text-muted-foreground">No songs in this category.</p>}
      </div>
    </div>
  );
}

function SpecialList({ title, icon, list }: { title: string; icon: React.ReactNode; list: Song[] }) {
  if (!list?.length) return null;
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      </div>
      <div className="grid gap-2">
        {list.map((s, i) => <SongRow key={`${s.song_name}-${i}`} song={s} idx={i + 1} />)}
      </div>
    </div>
  );
}

function SongRow({ song, idx, highlight }: { song: Song; idx: number; highlight?: boolean }) {
  const [copied, setCopied] = useState(false);
  const q = encodeURIComponent(`${song.song_name} ${song.artist}`);
  const copy = async () => {
    await navigator.clipboard.writeText(`${song.song_name} — ${song.artist}`);
    setCopied(true); setTimeout(() => setCopied(false), 1200);
  };
  return (
    <div className={`flex items-start gap-3 rounded-xl border p-3 ${highlight ? "border-amber-300/30 bg-amber-300/[0.04]" : "border-border bg-white/[0.02] hover:bg-white/[0.04]"}`}>
      <div className="grid size-8 shrink-0 place-items-center rounded-full bg-grad-brand/20 text-xs font-semibold">{idx}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{song.song_name}</div>
            <div className="truncate text-xs text-muted-foreground">{song.artist} · {song.language}</div>
          </div>
          <div className="flex shrink-0 gap-1.5 text-[10px]">
            <span className="rounded-full bg-white/5 px-2 py-0.5">Mood {song.mood_match_score}</span>
            <span className="rounded-full bg-white/5 px-2 py-0.5">Viral {song.viral_potential_score}</span>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{song.why_it_matches}</p>
        <div className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">Best for: <span className="text-foreground/80">{song.best_use_case}</span></div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <a href={`https://open.spotify.com/search/${q}`} target="_blank" rel="noreferrer"
             className="rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">Spotify</a>
          <a href={`https://music.apple.com/search?term=${q}`} target="_blank" rel="noreferrer"
             className="rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">Apple</a>
          <a href={`https://www.youtube.com/results?search_query=${q}`} target="_blank" rel="noreferrer"
             className="rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">YouTube</a>
          <button onClick={copy} className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-[11px] hover:bg-white/5">
            {copied ? <Check className="size-3" /> : <Copy className="size-3" />} {copied ? "Copied" : "Copy"}
          </button>
          <VaultSaveButton kind="song" title={`${song.song_name} — ${song.artist}`} payload={song} tiny />
        </div>
      </div>
    </div>
  );
}

function CaptionPairings({ items }: { items: MusicResult["caption_pairings"] }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="size-4" />
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Caption + song pairings</h3>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {items?.map((p, i) => (
          <div key={i} className="rounded-xl border border-border bg-white/[0.02] p-3">
            <p className="text-sm">"{p.caption}"</p>
            <div className="mt-2 text-xs"><span className="text-muted-foreground">🎵 </span>{p.song}</div>
            <p className="mt-1.5 text-xs text-muted-foreground">{p.why}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function PlaylistCard({ p }: { p: MusicResult["playlist"] }) {
  if (!p) return null;
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <ListMusic className="size-4" />
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Spotify playlist</h3>
      </div>
      <div className="rounded-xl border border-border bg-white/[0.02] p-4">
        <div className="text-lg font-semibold text-gradient">{p.name}</div>
        <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
        <div className="mt-2 inline-flex rounded-full border border-border bg-white/5 px-2.5 py-0.5 text-[11px]">Vibe · {p.vibe}</div>
      </div>
    </div>
  );
}
