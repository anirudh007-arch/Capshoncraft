import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { ResultsPanel } from "@/components/app/ResultsPanel";
import { analyzeAndGenerate, regenerate, type AIResult } from "@/lib/captions.functions";
import { Upload, ImagePlus, Loader2, X, RefreshCw, Globe } from "lucide-react";

const LANGS = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "ta", label: "Tamil" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
] as const;

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({ meta: [{ title: "Generate — CaptionCraft AI" }] }),
  component: GeneratePage,
});

function GeneratePage() {
  return (
    <AppShell>
      <Generator />
    </AppShell>
  );
}

function Generator() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [language, setLanguage] = useState<typeof LANGS[number]["code"]>("en");
  const [progress, setProgress] = useState(0);
  const [imageId, setImageId] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string>("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [result, setResult] = useState<AIResult | null>(null);
  const [generationId, setGenerationId] = useState<string | null>(null);

  const analyzeFn = useServerFn(analyzeAndGenerate);
  const regenFn = useServerFn(regenerate);

  const onDrop = useCallback((accepted: File[], rejected: any[]) => {
    if (rejected.length) {
      const r = rejected[0];
      toast.error(r.errors?.[0]?.message ?? "File rejected");
      return;
    }
    const f = accepted[0];
    if (!f) return;
    if (f.size > MAX_BYTES) {
      toast.error("Max file size is 10MB");
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setImageId(null);
    setGenerationId(null);
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: ACCEPT, maxSize: MAX_BYTES, multiple: false, disabled: false,
  });

  const generateMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pick an image first");
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id;
      if (!uid) throw new Error("Please sign in again");

      // Simulated upload progress (Supabase JS v2 doesn't expose progress events natively)
      setProgress(8);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const tick = setInterval(() => setProgress((p) => Math.min(70, p + 6)), 220);
      const { error: upErr } = await supabase.storage.from("uploads").upload(path, file, {
        contentType: file.type, upsert: false,
      });
      clearInterval(tick);
      if (upErr) throw upErr;
      setStoragePath(path);
      setProgress(82);

      const res = await analyzeFn({
        data: { storage_path: path, file_name: file.name, file_size: file.size, language },
      });
      setProgress(100);
      return res;
    },
    onSuccess: (res) => {
      setImageId(res.image_id);
      setGenerationId(res.generation_id);
      setSignedUrl(res.signed_url);
      setResult(res.result);
      toast.success("Captions ready ✨");
      setTimeout(() => setProgress(0), 800);
    },
    onError: (err) => {
      toast.error((err as Error).message);
      setProgress(0);
    },
  });

  const regenMut = useMutation({
    mutationFn: async () => {
      if (!imageId) throw new Error("Generate first");
      return regenFn({ data: { image_id: imageId, language } });
    },
    onSuccess: (res) => {
      setGenerationId(res.generation_id);
      setResult(res.result);
      toast.success("Fresh captions ready");
    },
    onError: (err) => toast.error((err as Error).message),
  });

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null); setPreview(""); setResult(null);
    setImageId(null); setGenerationId(null); setSignedUrl(""); setStoragePath(null);
  };

  const displayUrl = signedUrl || preview;

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="space-y-4">
        <div className="glass-strong rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Upload image</h2>
            <LanguagePicker value={language} onChange={setLanguage} />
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
                <img src={displayUrl} alt="Preview" className="aspect-video w-full object-cover" />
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
                {progress < 80 ? "Uploading…" : progress < 100 ? "Analyzing image with vision AI…" : "Done"}
              </p>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <button
              onClick={() => generateMut.mutate()}
              disabled={!file || generateMut.isPending}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
            >
              {generateMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
              Generate captions
            </button>
            {result && (
              <button
                onClick={() => regenMut.mutate()}
                disabled={regenMut.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm hover:bg-white/5 disabled:opacity-50"
              >
                {regenMut.isPending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                Regenerate
              </button>
            )}
          </div>
        </div>

        {result && <AnalysisCard result={result} />}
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
                  <ImagePlus className="size-7 text-foreground/80" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">Your captions appear here</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Upload an image to get 25+ captions, hashtags, platform variants, and a viral score.
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={generationId ?? "r"}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <ResultsPanel
                result={result}
                imageId={imageId ?? undefined}
                generationId={generationId ?? undefined}
                storagePath={storagePath ?? undefined}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function LanguagePicker({ value, onChange }: { value: string; onChange: (v: any) => void }) {
  return (
    <label className="inline-flex items-center gap-2 rounded-full border border-border bg-white/5 px-3 py-1.5 text-xs">
      <Globe className="size-3.5" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent outline-none"
      >
        {LANGS.map((l) => <option key={l.code} value={l.code} className="bg-card">{l.label}</option>)}
      </select>
    </label>
  );
}

function AnalysisCard({ result }: { result: AIResult }) {
  const a = result.analysis;
  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Vision analysis</h3>
        <span className="rounded-full bg-grad-brand/20 px-2.5 py-1 text-xs">Emotion: {result.emotion}</span>
      </div>
      <p className="text-sm">{a.description}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <Field label="Scene" value={a.scene} />
        <Field label="Environment" value={a.environment} />
      </div>
      <TagRow label="Objects" tags={a.objects} />
      <TagRow label="Activities" tags={a.activities} />
      <TagRow label="Mood" tags={a.mood} />
      <TagRow label="Colors" tags={a.colors} />
      <div className="mt-5 grid grid-cols-3 gap-2">
        <Score label="Viral" value={result.viral_score} />
        <Score label="Creativity" value={result.creativity_score} />
        <Score label="Engagement" value={result.engagement_score} />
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

function TagRow({ label, tags }: { label: string; tags?: string[] }) {
  if (!tags?.length) return null;
  return (
    <div className="mt-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {tags.map((t, i) => (
          <span key={`${t}-${i}`} className="rounded-full border border-border bg-white/5 px-2.5 py-0.5 text-xs">{t}</span>
        ))}
      </div>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-white/[0.03] p-3 text-center">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-xl font-bold text-gradient">{value}</div>
      <div className="mx-auto mt-1 h-1 w-full overflow-hidden rounded-full bg-white/5">
        <div className="h-full bg-grad-brand" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  );
}
