import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Upload, Loader2, X, Copy, LayoutGrid, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { generateCarousel, type CarouselSlide } from "@/lib/studio.functions";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";

const MAX = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/carousel")({
  head: () => ({ meta: [{ title: "Carousel Generator — CapshonCraft Studio" }] }),
  component: () => <AppShell><CarouselPage /></AppShell>,
});

function CarouselPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const fn = useServerFn(generateCarousel);

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]; if (!f) return;
    if (f.size > MAX) return toast.error("Max 10MB");
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setPreview(URL.createObjectURL(f));
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: ACCEPT, maxSize: MAX, multiple: false });

  const m = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pick an image");
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id; if (!uid) throw new Error("Sign in again");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${uid}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("uploads").upload(path, file, { contentType: file.type });
      if (error) throw error;
      return fn({ data: { storage_path: path, language: "en" } });
    },
    onSuccess: () => toast.success("Carousel ready"),
    onError: (e) => toast.error((e as Error).message),
  });

  const slides: CarouselSlide[] = m.data?.result?.slides ?? [];

  const copyAll = () => {
    const txt = slides.map((s, i) => `Slide ${i + 1} · ${s.role}\n${s.title}\n${s.body}`).join("\n\n---\n\n");
    navigator.clipboard.writeText(txt).then(() => toast.success("All slides copied"));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="glass-strong h-fit rounded-2xl p-5">
        <h1 className="text-lg font-semibold flex items-center gap-2"><LayoutGrid className="size-5" /> Carousel Generator</h1>
        <p className="mt-1 text-sm text-muted-foreground">5-slide carousel: Hook → Problem → Insight → Solution → CTA.</p>
        {!preview ? (
          <div
            {...getRootProps()}
            className={`mt-4 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-8 text-center ${
              isDragActive ? "border-primary bg-white/5" : "border-border hover:bg-white/[0.03]"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="size-6" />
            <p className="mt-3 text-sm">Drop an image or click</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="relative overflow-hidden rounded-xl">
              <img src={preview} alt="" className="aspect-video w-full object-cover" />
              <button onClick={() => { setFile(null); setPreview(""); }} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5"><X className="size-4" /></button>
            </div>
          </div>
        )}
        <button
          onClick={() => m.mutate()}
          disabled={!file || m.isPending}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
        >
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <LayoutGrid className="size-4" />}
          Generate carousel
        </button>
      </div>

      <div>
        {!m.data ? (
          <div className="glass grid min-h-[60vh] place-items-center rounded-2xl p-10 text-center text-sm text-muted-foreground">
            Upload an image to design a 5-slide carousel.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-semibold">{m.data.result.topic}</h2>
                <p className="text-xs text-muted-foreground">{slides.length} slides</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={copyAll} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10">
                  <Copy className="size-3.5" /> Copy all slides
                </button>
                <VaultSaveButton kind="carousel" title={m.data.result.topic} payload={m.data.result} tiny />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {slides.map((s, i) => <SlideCard key={i} index={i} slide={s} />)}
            </div>
            {m.data.result.hashtags?.length > 0 && (
              <div className="glass rounded-2xl p-4">
                <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Hashtags</div>
                <div className="flex flex-wrap gap-1.5">
                  {m.data.result.hashtags.map((h) => (
                    <span key={h} className="rounded-full border border-border bg-white/5 px-2.5 py-1 text-xs">{h}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SlideCard({ index, slide }: { index: number; slide: CarouselSlide }) {
  const [done, setDone] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(`${slide.title}\n\n${slide.body}`);
    setDone(true); setTimeout(() => setDone(false), 1200);
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}
      className="glass relative overflow-hidden rounded-2xl p-5"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-grad-brand opacity-20 blur-2xl" />
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-grad-brand/25 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest">
          {index + 1} · {slide.role}
        </span>
        <button onClick={copy} className="inline-flex items-center gap-1 rounded-full border border-border bg-white/5 px-2 py-1 text-xs hover:bg-white/10">
          {done ? <Check className="size-3" /> : <Copy className="size-3" />}
        </button>
      </div>
      <h3 className="mt-3 text-lg font-bold leading-tight">{slide.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-foreground/85 whitespace-pre-line">{slide.body}</p>
    </motion.div>
  );
}
