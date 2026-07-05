import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from "sonner";
import { Upload, Loader2, X, Wand2, Calendar as CalendarIcon, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { generateCalendar, type CalendarResult } from "@/lib/calendar.functions";
import { CopyButton } from "@/components/app/ResultsPanel";
import { VaultSaveButton } from "@/components/app/VaultSaveButton";
import { buildIcs, downloadFile } from "@/lib/ics";

const MAX = 10 * 1024 * 1024;
const ACCEPT = { "image/jpeg": [".jpg",".jpeg"], "image/png": [".png"], "image/webp": [".webp"] };

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({ meta: [{ title: "Content Calendar — CapshonCraft" }] }),
  component: () => <AppShell><CalendarPage /></AppShell>,
});

function CalendarPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [days, setDays] = useState<7 | 14 | 30>(7);
  const [niche, setNiche] = useState("");
  const [result, setResult] = useState<CalendarResult | null>(null);
  const fn = useServerFn(generateCalendar);

  const onDrop = useCallback((accepted: File[]) => {
    const f = accepted[0]; if (!f) return;
    if (f.size > MAX) return toast.error("Max 10MB");
    if (preview) URL.revokeObjectURL(preview);
    setFile(f); setPreview(URL.createObjectURL(f)); setStoragePath(null); setResult(null);
  }, [preview]);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: ACCEPT, maxSize: MAX, multiple: false });

  const m = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Upload your anchor image first");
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
      const res = await fn({ data: { storage_path: path, days, niche: niche || undefined } });
      return res.result;
    },
    onSuccess: (r) => { setResult(r); toast.success(`${r.days.length}-day plan ready`); },
    onError: (e) => toast.error((e as Error).message),
  });

  const exportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = u; a.download = `content-plan-${days}d.json`; a.click(); URL.revokeObjectURL(u);
  };

  const exportIcs = () => {
    if (!result) return;
    const ics = buildIcs(
      `CapshonCraft ${days}-day plan`,
      result.days.map((d, i) => ({
        uid: `${days}d-${i}-${d.date}`,
        date: d.date,
        title: `${d.format}: ${d.theme}`,
        description: `${d.caption}\n\n${d.hashtags.join(" ")}`,
      })),
    );
    downloadFile(`capshoncraft-${days}d.ics`, ics, "text/calendar");
    toast.success("Calendar (.ics) downloaded");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
      <div className="glass-strong h-fit rounded-2xl p-5">
        <h1 className="flex items-center gap-2 text-lg font-semibold"><CalendarIcon className="size-5" /> Content Calendar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Generate a 7, 14 or 30 day plan from one anchor image.</p>

        {!preview ? (
          <div {...getRootProps()} className={`mt-4 grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed p-8 text-center ${isDragActive ? "border-primary bg-white/5" : "border-border hover:bg-white/[0.03]"}`}>
            <input {...getInputProps()} />
            <Upload className="size-6" />
            <p className="mt-3 text-sm">Drop your hero image or click</p>
          </div>
        ) : (
          <div className="relative mt-4 overflow-hidden rounded-xl">
            <img src={preview} alt="" className="aspect-video w-full object-cover" />
            <button onClick={() => { setFile(null); setPreview(""); setStoragePath(null); setResult(null); }} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5"><X className="size-4" /></button>
          </div>
        )}

        <label className="mt-4 block text-xs text-muted-foreground">Niche (optional)
          <input value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="e.g. solo travel, fintech, fitness coach"
            className="mt-1 w-full rounded-xl border border-border bg-white/5 px-3 py-2 text-sm outline-none" />
        </label>

        <div className="mt-3 flex gap-1.5">
          {[7, 14, 30].map((n) => (
            <button key={n} onClick={() => setDays(n as any)}
              className={`flex-1 rounded-full px-3 py-1.5 text-xs ${days === n ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"}`}>
              {n} days
            </button>
          ))}
        </div>

        <button onClick={() => m.mutate()} disabled={!file || m.isPending}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-grad-brand px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-50">
          {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />}
          Build plan
        </button>
      </div>

      <div>
        {!result ? (
          <div className="glass grid min-h-[60vh] place-items-center rounded-2xl p-10 text-center text-sm text-muted-foreground">
            Your day-by-day content plan will appear here.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="glass rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">{result.summary}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={exportIcs} className="inline-flex items-center gap-1 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white shadow-glow">
                  <CalendarIcon className="size-3.5" /> Download .ics
                </button>
                <button onClick={exportJson} className="inline-flex items-center gap-1 rounded-full border border-border bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10">
                  <Download className="size-3.5" /> JSON
                </button>
                <VaultSaveButton kind="calendar" title={`${days}-day plan`} payload={result} tiny />
              </div>
            </div>
            <div className="grid gap-3">
              {result.days.map((d) => (
                <div key={d.day} className="glass rounded-2xl p-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Day {d.day} · {d.date}</div>
                      <h3 className="mt-0.5 text-base font-semibold">{d.theme}</h3>
                    </div>
                    <span className="rounded-full bg-grad-brand/20 px-2.5 py-1 text-[11px]">{d.format}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-line text-sm">{d.caption}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {d.hashtags.map((h, i) => (
                      <span key={i} className="rounded-full border border-border bg-white/5 px-2 py-0.5 text-[11px]">{h}</span>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-end"><CopyButton tiny text={`${d.caption}\n\n${d.hashtags.join(" ")}`} /></div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
