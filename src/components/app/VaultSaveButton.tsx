import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bookmark, Check, Loader2 } from "lucide-react";
import { addToVault, type VaultKind } from "@/lib/vault.functions";

export function VaultSaveButton({
  kind, title, payload, tiny, label,
}: { kind: VaultKind; title?: string; payload: any; tiny?: boolean; label?: string }) {
  const [saved, setSaved] = useState(false);
  const fn = useServerFn(addToVault);
  const m = useMutation({
    mutationFn: () => fn({ data: { kind, title, payload } }),
    onSuccess: () => { setSaved(true); toast.success("Saved to Vault"); },
    onError: (e) => toast.error((e as Error).message),
  });
  return (
    <button
      onClick={(e) => { e.stopPropagation(); if (!saved) m.mutate(); }}
      disabled={m.isPending || saved}
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-white/5 ${
        tiny ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-xs"
      } hover:bg-white/10 disabled:opacity-70 ${saved ? "text-[oklch(0.78_0.16_210)]" : ""}`}
      aria-label="Save to Vault"
      title="Save to Vault"
    >
      {m.isPending ? <Loader2 className="size-3.5 animate-spin" /> : saved ? <Check className="size-3.5" /> : <Bookmark className={`size-3.5 ${saved ? "fill-current" : ""}`} />}
      {label ?? (saved ? "Saved" : "Save")}
    </button>
  );
}
