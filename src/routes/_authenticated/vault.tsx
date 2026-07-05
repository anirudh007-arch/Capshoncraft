import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2, Archive } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { listVault, removeFromVault, type VaultKind } from "@/lib/vault.functions";
import { CopyButton } from "@/components/app/ResultsPanel";

export const Route = createFileRoute("/_authenticated/vault")({
  head: () => ({ meta: [{ title: "Content Vault — CapshonCraft" }] }),
  component: () => <AppShell><VaultPage /></AppShell>,
});

const KINDS: { key: VaultKind | "all"; label: string; emoji: string }[] = [
  { key: "all", label: "All", emoji: "📦" },
  { key: "caption", label: "Captions", emoji: "✍️" },
  { key: "song", label: "Songs", emoji: "🎵" },
  { key: "reel", label: "Reels", emoji: "🎬" },
  { key: "carousel", label: "Carousels", emoji: "🧩" },
  { key: "sticker", label: "Stickers", emoji: "🎨" },
  { key: "meme", label: "Memes", emoji: "😂" },
  { key: "calendar", label: "Calendars", emoji: "📅" },
];

function VaultPage() {
  const [tab, setTab] = useState<VaultKind | "all">("all");
  const list = useServerFn(listVault);
  const remove = useServerFn(removeFromVault);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["vault"], queryFn: () => list() });
  const items = (data?.items ?? []).filter((i) => tab === "all" || i.kind === tab);
  const m = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["vault"] }); toast.success("Removed"); },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold"><Archive className="size-6" /> Content Vault</h1>
        <p className="text-sm text-muted-foreground">Everything you've saved across the studio.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {KINDS.map((k) => (
          <button key={k.key} onClick={() => setTab(k.key)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${tab === k.key ? "bg-grad-brand text-white shadow-glow" : "border border-border bg-white/5 hover:bg-white/10"}`}>
            <span>{k.emoji}</span> {k.label}
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <div className="glass grid min-h-[40vh] place-items-center rounded-2xl p-10 text-center text-sm text-muted-foreground">
          Nothing here yet. Save items from Music, Reels, Carousels, Stickers and more.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((it) => {
            const text = typeof it.payload === "string" ? it.payload : it.payload?.text ?? JSON.stringify(it.payload, null, 2);
            return (
              <div key={it.id} className="glass rounded-2xl p-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{it.kind} · {new Date(it.created_at).toLocaleDateString()}</div>
                  <div className="flex items-center gap-1">
                    <CopyButton tiny text={text} />
                    <button onClick={() => m.mutate(it.id)} className="rounded-full border border-border bg-white/5 p-1.5 text-xs hover:bg-white/10" aria-label="Remove"><Trash2 className="size-3.5" /></button>
                  </div>
                </div>
                {it.title && <div className="mb-1 text-sm font-semibold">{it.title}</div>}
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-white/[0.02] p-3 text-xs">{text}</pre>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
