import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2, Wand2, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { generateToolkit, type ToolkitResult } from "@/lib/toolkit.functions";
import { usePersona, PersonaPicker } from "@/components/app/PersonaPicker";
import { CopyButton } from "@/components/app/ResultsPanel";

export const Route = createFileRoute("/_authenticated/toolkit")({
  head: () => ({ meta: [{ title: "Influencer Toolkit — CapshonCraft" }] }),
  component: () => <AppShell><ToolkitPage /></AppShell>,
});

function ToolkitPage() {
  const [niche, setNiche] = useState("aesthetic lifestyle");
  const [persona] = usePersona();
  const [r, setR] = useState<ToolkitResult | null>(null);
  const fn = useServerFn(generateToolkit);
  const m = useMutation({
    mutationFn: () => fn({ data: { niche, persona } }),
    onSuccess: (res) => { setR(res.result); toast.success("Toolkit ready"); },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-2xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="size-5" /> Influencer Toolkit</h1>
            <p className="mt-1 text-sm text-muted-foreground">Bios, handles, CTAs, content pillars, and niche ideas.</p>
          </div>
          <PersonaPicker />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
          <input value={niche} onChange={(e) => setNiche(e.target.value)}
            className="rounded-xl border border-border bg-white/5 px-3 py-2 text-sm outline-none"
            placeholder="Your niche (e.g. minimal interior design, indie hacker)" />
          <button onClick={() => m.mutate()} disabled={!niche || m.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-grad-brand px-4 py-2 text-sm font-semibold text-white shadow-glow disabled:opacity-50">
            {m.isPending ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />} Build toolkit
          </button>
        </div>
      </div>

      {r && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4 lg:grid-cols-2">
          <Block title="📝 Bios" items={r.bios} />
          <Block title="@ Usernames" items={r.usernames} />
          <Block title="📣 CTAs" items={r.ctas} />
          <Block title="🌱 Adjacent niches" items={r.niche_suggestions} />
          <div className="glass rounded-2xl p-5 lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">🏛 Content pillars</h3>
            <div className="grid gap-2 md:grid-cols-2">
              {r.content_pillars.map((p, i) => (
                <div key={i} className="rounded-xl border border-border bg-white/[0.025] p-3">
                  <div className="text-sm font-semibold">{p.pillar}</div>
                  <p className="text-xs text-muted-foreground">{p.description}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      <ul className="space-y-2">
        {items.map((s, i) => (
          <li key={i} className="flex items-start gap-2 rounded-xl border border-border bg-white/[0.025] p-3 text-sm">
            <span className="flex-1">{s}</span>
            <CopyButton tiny text={s} />
          </li>
        ))}
      </ul>
    </div>
  );
}
