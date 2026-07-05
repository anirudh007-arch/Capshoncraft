import { useServerFn } from "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app/AppShell";
import { listSaved, deleteSaved } from "@/lib/captions.functions";
import { CopyButton } from "@/components/app/ResultsPanel";
import { Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/saved")({
  head: () => ({ meta: [{ title: "Saved — CaptionCraft AI" }] }),
  component: () => <AppShell><SavedView /></AppShell>,
});

function SavedView() {
  const listFn = useServerFn(listSaved);
  const delFn = useServerFn(deleteSaved);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["saved"], queryFn: () => listFn() });

  const del = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => { toast.success("Removed"); qc.invalidateQueries({ queryKey: ["saved"] }); },
  });

  const saved = data?.saved ?? [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Saved captions</h1>
        <p className="text-sm text-muted-foreground">Your favorites, all in one place.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-3">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="glass h-20 animate-shimmer rounded-2xl" />)}</div>
      ) : saved.length === 0 ? (
        <div className="glass grid place-items-center rounded-2xl p-16 text-center">
          <Heart className="mx-auto size-10 text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No favorites yet — tap the bookmark icon on any caption.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {saved.map((s: any) => (
            <div key={s.id} className="glass flex items-start justify-between gap-3 rounded-2xl p-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
                  <span className="rounded-full bg-white/5 px-2 py-0.5">{s.style}</span>
                  {s.platform && <span className="rounded-full bg-white/5 px-2 py-0.5">{s.platform}</span>}
                  <span>· {new Date(s.created_at).toLocaleDateString()}</span>
                </div>
                <p className="whitespace-pre-line text-sm">{s.caption_text}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <CopyButton tiny text={s.caption_text} />
                <button
                  onClick={() => del.mutate(s.id)}
                  className="rounded-full border border-border bg-white/5 p-1.5 hover:bg-white/10"
                  aria-label="Delete"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
