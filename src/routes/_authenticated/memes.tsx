import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Upload, Loader2, X, Wand2, Laugh } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { generateMemes, type MemeResult } from "@/lib/memes.functions";
import { CopyButton } from "@/components/app/ResultsPanel";

const MAX = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/memes")({
  head: () => ({ meta: [{ title: "Meme Studio — CapshonCraft" }] }),
  component: () => <AppShell><MemesPage /></AppShell>,
});

function MemesPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [result, setResult] = useState<MemeResult | null>(null);
  const fn = useServerFn(generateMemes);

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]; if (!f) return;
    if (f.size > MAX) return toast.error("Max 10MB");
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setPreview(URL.createObjectURL(f));
    setStoragePath(null); setResult(null);
  }, [preview]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: ACCEPT, maxSize: MAX, multiple: false });

  const m = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Pick an image");
      let path = storagePath;
      if (!path) {
        const { data: u } = await supabase.auth.getUser();
        const uid = u.user?.id; if (!uid) throw new Error("Sign in again");
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        path = `${uid}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from("uploads").upload(path, file, { contentType: file.type });
        if (error) throw error;
        setStoragePath(path);
      }
      const res = await fn({ data: { storage_path: path } });
      return res.result;
    },
    onSuccess: (r) => { setResult(r); toast.success("Memes ready 😂"); },
    onError: (e) => toast.error((e as Error).message),
  });

  const groups: { key: keyof MemeResult; label: string; emoji: string }[] = [
    { key: "captions",  label: "Caption memes",   emoji: "💬" },
    { key: "relatable", label: "Relatable memes", emoji: "💯" },
    { key: "viral",     label: "Viral memes",     emoji: "🔥" },
    { key: "roast",     label: "Roast memes",     emoji: "😎" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="glass-strong h-fit rounded-2xl p-5">
        <h1 className="flex items-center gap-2 text-lg font-semibold"><Laugh className="size-5" /> Meme Studio</h1>
        <p className="mt-1 text-sm text-muted-foreground">Drop a photo. Get four flavors of memes.</p>

        {!preview ? (
          <div {...getRootProps()} className={`mt-4 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-8 text-center ${isDragActive ? "border-primary bg-white/5" : "border-border hover:bg-white/[0.03]"}`}>
            <input {...getInputProps()} />
            <Upload className="size-6" />
            <p className="mt-3 text-sm">Drop a photo or click</p>
          </div>
        ) : (
          <div className="relative mt-4 overflow-hidden rounded-xl">
            <img src={preview} alt="" className="aspect-square w-full object-cover" />
            <button onClick={() => { setFile(null); setPreview(""); setStoragePath(null); setResult(null); }} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5"><X className="size-4" /></button>
          </div>
        )}

        <button
          onClick={() => m.mutate()}
          disabled={!file || m.isPending}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50"
        >
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
          Generate memes
        </button>
      </div>

      <div>
        {!result ? (
          <div className="glass grid min-h-[60vh] place-items-center rounded-2xl p-10 text-center text-sm text-muted-foreground">
            Memes will appear here once you generate.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {groups.map((g) => (
              <motion.div key={g.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-2xl p-4">
                <h3 className="text-sm font-semibold">{g.emoji} {g.label}</h3>
                <ul className="mt-3 space-y-2">
                  {(result[g.key] as string[]).map((c, i) => (
                    <li key={i} className="flex items-start gap-2 rounded-xl border border-border bg-white/[0.025] p-3">
                      <p className="flex-1 text-sm leading-snug">{c}</p>
                      <CopyButton tiny text={c} />
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
