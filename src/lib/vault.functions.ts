import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type VaultKind = "caption" | "song" | "reel" | "carousel" | "sticker" | "meme" | "calendar";
const KINDS = ["caption","song","reel","carousel","sticker","meme","calendar"] as const;

export const addToVault = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      kind: z.enum(KINDS),
      title: z.string().max(200).optional(),
      payload: z.any(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await (supabase as any)
      .from("vault_items")
      .insert({ user_id: userId, kind: data.kind, title: data.title ?? null, payload: data.payload })
      .select("id").single();
    if (error) throw error;
    await (supabase as any).from("events").insert({ user_id: userId, event_type: "vault_saved", payload: { kind: data.kind } });
    return { id: row.id as string };
  });

export const listVault = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await (supabase as any)
      .from("vault_items").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(200);
    return { items: (data ?? []) as { id: string; kind: VaultKind; title: string | null; payload: any; created_at: string }[] };
  });

export const removeFromVault = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await (supabase as any).from("vault_items").delete().eq("id", data.id).eq("user_id", userId);
    return { ok: true };
  });

export const recentEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await (supabase as any)
      .from("events").select("id, event_type, payload, created_at").eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(20);
    return { events: data ?? [] };
  });
