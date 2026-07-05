import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/app/AppShell";
import { listHistory, deleteImage } from "@/lib/captions.functions";
import { Trash2, ImagePlus, ArrowRight } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — CaptionCraft AI" }] }),
  component: () => <AppShell><HistoryView /></AppShell>,
});

function HistoryView() {
  const listFn = useServerFn(listHistory);
  const delFn = useServerFn(deleteImage);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["history"],
    queryFn: () => listFn(),
  });

  const m = useMutation({
    mutationFn: (image_id: string) => delFn({ data: { image_id } }),
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["history"] }); },
    onError: (e) => toast.error((e as Error).message),
  });

  const images = data?.images ?? [];
  const gens = data?.generations ?? [];
  const genCounts = (gens as any[]).reduce<Record<string, number>>((acc, g) => {
    acc[g.image_id] = (acc[g.image_id] ?? 0) + 1; return acc;
  }, {});

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">History</h1>
          <p className="text-sm text-muted-foreground">Your last 50 uploads.</p>
        </div>
        <Link to="/app" className="inline-flex items-center gap-2 rounded-full bg-grad-brand px-4 py-2 text-sm font-semibold text-white shadow-glow">
          <ImagePlus className="size-4" /> New upload
        </Link>
      </div>

      {isLoading ? (
        <SkeletonGrid />
      ) : images.length === 0 ? (
        <Empty />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img: any) => (
            <div key={img.id} className="group glass overflow-hidden rounded-2xl">
              <div className="relative aspect-[4/3] overflow-hidden bg-white/5">
                {img.public_url ? (
                  <img src={img.public_url} alt={img.file_name ?? ""} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                ) : (
                  <div className="grid size-full place-items-center text-muted-foreground">No preview</div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 text-xs text-white/90">
                  {new Date(img.created_at).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center justify-between p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{img.file_name || "Untitled"}</div>
                  <div className="text-xs text-muted-foreground">
                    {(genCounts[img.id] ?? 0)} generation{(genCounts[img.id] ?? 0) === 1 ? "" : "s"}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => m.mutate(img.id)}
                    className="rounded-full border border-border bg-white/5 p-1.5 text-xs hover:bg-white/10"
                    aria-label="Delete"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <Link
                    to="/app"
                    className="inline-flex items-center gap-1 rounded-full bg-grad-brand px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Open <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass aspect-[4/3] animate-shimmer rounded-2xl" />
      ))}
    </div>
  );
}

function Empty() {
  return (
    <div className="glass grid place-items-center rounded-2xl p-16 text-center">
      <div>
        <h3 className="text-lg font-semibold">Nothing yet</h3>
        <p className="mt-1 text-sm text-muted-foreground">Upload your first image to get started.</p>
        <Link to="/app" className="mt-5 inline-flex items-center gap-2 rounded-full bg-grad-brand px-4 py-2 text-sm font-semibold text-white shadow-glow">
          <ImagePlus className="size-4" /> Upload
        </Link>
      </div>
    </div>
  );
}
