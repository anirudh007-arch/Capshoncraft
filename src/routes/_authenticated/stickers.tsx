import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Upload, Loader2, X, Download, Sticker as StickerIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { generateSticker, type StickerStyle } from "@/lib/stickers.functions";
import { CopyButton } from "@/components/app/ResultsPanel";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";

const MAX = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

const STYLES: { key: StickerStyle; label: string; emoji: string }[] = [
  { key: "classic",   label: "Classic",         emoji: "🎨" },
  { key: "meme",      label: "Meme",            emoji: "😎" },
  { key: "funny",     label: "Funny",           emoji: "🤣" },
  { key: "whatsapp",  label: "WhatsApp",        emoji: "💬" },
  { key: "telegram",  label: "Telegram",        emoji: "✈️" },
  { key: "instagram", label: "Instagram Story", emoji: "📸" },
];

export const Route = createFileRoute("/_authenticated/stickers")({
  head: () => ({ meta: [{ title: "Sticker Maker — CapshonCraft Studio" }] }),
  component: () => <AppShell><StickerPage /></AppShell>,
});

function StickerPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [results, setResults] = useState<Partial<Record<StickerStyle, { url: string; captions: string[] }>>>({});
  const fn = useServerFn(generateSticker);

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]; if (!f) return;
    if (f.size > MAX) return toast.error("Max 10MB");
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setPreview(URL.createObjectURL(f));
    setStoragePath(null); setResults({});
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: ACCEPT, maxSize: MAX, multiple: false });

  const ensureUploaded = async (): Promise<string> => {
    if (storagePath) return storagePath;
    if (!file) throw new Error("Pick an image");
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id; if (!uid) throw new Error("Sign in again");
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
    const path = `${uid}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("uploads").upload(path, file, { contentType: file.type });
    if (error) throw error;
    setStoragePath(path);
    return path;
  };

  const m = useMutation({
    mutationFn: async (style: StickerStyle) => {
      const path = await ensureUploaded();
      const res = await fn({ data: { storage_path: path, style } });
      return { ...res, style };
    },
    onSuccess: (res) => {
      setResults((r) => ({ ...r, [res.style]: { url: res.image_data_url, captions: res.captions } }));
      toast.success(`${res.style} sticker ready`);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="glass-strong h-fit rounded-2xl p-5">
        <h1 className="text-lg font-semibold flex items-center gap-2"><StickerIcon className="size-5" /> Sticker Maker</h1>
        <p className="mt-1 text-sm text-muted-foreground">Turn your photo into shareable, WhatsApp-ready stickers.</p>

        {!preview ? (
          <div
            {...getRootProps()}
            className={`mt-4 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-8 text-center ${
              isDragActive ? "border-primary bg-white/5" : "border-border hover:bg-white/[0.03]"
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="size-6" />
            <p className="mt-3 text-sm">Drop a photo or click</p>
          </div>
        ) : (
          <div className="mt-4 relative overflow-hidden rounded-xl">
            <img src={preview} alt="" className="aspect-square w-full object-cover" />
            <button onClick={() => { setFile(null); setPreview(""); setStoragePath(null); setResults({}); }} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5"><X className="size-4" /></button>
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          {STYLES.map((s) => (
            <button
              key={s.key}
              onClick={() => m.mutate(s.key)}
              disabled={!file || m.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-white/5 px-3 py-2 text-xs hover:bg-white/10 disabled:opacity-50"
            >
              {m.isPending && m.variables === s.key ? <Loader2 className="size-3.5 animate-spin" /> : <span>{s.emoji}</span>}
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Stickers export as PNG with a clean background, ready for WhatsApp, Telegram, and IG Stories.</p>
      </div>

      <div>
        {Object.keys(results).length === 0 ? (
          <div className="glass grid min-h-[60vh] place-items-center rounded-2xl p-10 text-center text-sm text-muted-foreground">
            Upload a photo and pick a sticker style to generate.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {STYLES.map((s) => {
              const r = results[s.key]; if (!r) return null;
              return (
                <motion.div
                  key={s.key}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                  className="glass rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{s.emoji} {s.label}</h3>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={r.url}
                        download={`capshoncraft-${s.key}.png`}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-white/5 px-2 py-1 text-xs hover:bg-white/10"
                      >
                        <Download className="size-3" /> PNG
                      </a>
                      <VaultSaveButton kind="sticker" title={`${s.label} sticker`} payload={{ style: s.key, captions: r.captions, image_data_url: r.url }} tiny />
                    </div>
                  </div>
                  <div className="mt-3 grid place-items-center overflow-hidden rounded-xl bg-[conic-gradient(at_top_left,_oklch(1_0_0_/_0.06),_transparent_40%)] p-3">
                    <img src={r.url} alt={s.label} className="max-h-72 w-auto object-contain" />
                  </div>
                  {r.captions.length > 0 && (
                    <div className="mt-3">
                      <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">Sticker text ideas</div>
                      <div className="flex flex-wrap gap-1.5">
                        {r.captions.map((c, i) => (
                          <span key={i} className="inline-flex items-center gap-1 rounded-full border border-border bg-white/5 px-2.5 py-1 text-xs">
                            {c} <CopyButton tiny text={c} />
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
