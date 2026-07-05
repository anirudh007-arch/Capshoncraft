import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const LANGUAGES = ["en", "hi", "ta", "es", "fr"] as const;
const LANG_LABELS: Record<(typeof LANGUAGES)[number], string> = {
  en: "English", hi: "Hindi", ta: "Tamil", es: "Spanish", fr: "French",
};

const STYLES = ["instagram", "professional", "funny", "motivational", "minimal"] as const;
const PLATFORMS = ["instagram", "linkedin", "twitter", "facebook"] as const;

export type CaptionStyle = (typeof STYLES)[number];
export type Platform = (typeof PLATFORMS)[number];
export type Language = (typeof LANGUAGES)[number];

export type AIResult = {
  analysis: {
    description: string;
    objects: string[];
    scene: string;
    activities: string[];
    mood: string[];
    colors: string[];
    environment: string;
  };
  captions: Record<CaptionStyle, string[]>;
  platforms: Record<Platform, string>;
  hashtags: { trending: string[]; niche: string[]; broad: string[] };
  viral_score: number;
  creativity_score: number;
  engagement_score: number;
  emotion: string;
};

/** Convert a private-storage file to a base64 data URL we can pass to the vision model. */
async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  const mime = data.type || "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function buildPrompt(language: Language, regenerateNonce?: string) {
  const langName = LANG_LABELS[language];
  return `You are CaptionCraft AI — an expert at computer-vision-driven social media copy.

Analyze the attached image deeply. Then return ONE JSON object (no prose, no markdown) with EXACTLY this shape:

{
  "analysis": {
    "description": "1-2 sentence vivid description",
    "objects": ["string", ...],
    "scene": "short scene label",
    "activities": ["string", ...],
    "mood": ["string", ...],
    "colors": ["dominant color names", ...],
    "environment": "indoor/outdoor/etc with detail"
  },
  "captions": {
    "instagram":    ["5 punchy, emoji-friendly captions"],
    "professional": ["5 polished, authoritative captions"],
    "funny":        ["5 witty/relatable captions, light emoji ok"],
    "motivational": ["5 inspirational, poetic captions"],
    "minimal":      ["5 ultra-short captions, max 4 words"]
  },
  "platforms": {
    "instagram": "ONE caption tuned for IG (emoji, hashtag-friendly, 1-3 lines)",
    "linkedin":  "ONE caption tuned for LinkedIn (professional, story-driven, 2-4 lines, no hashtags inline)",
    "twitter":   "ONE caption tuned for X/Twitter (<=240 chars, punchy)",
    "facebook":  "ONE caption tuned for Facebook (warm, conversational, 2-3 lines)"
  },
  "hashtags": {
    "trending": ["10 trending, broad-reach hashtags WITH leading #"],
    "niche":    ["8 specific niche hashtags WITH leading #"],
    "broad":    ["6 general broad hashtags WITH leading #"]
  },
  "viral_score":      85,
  "creativity_score": 80,
  "engagement_score": 78,
  "emotion": "ONE word from: Happy, Excited, Romantic, Calm, Adventure, Luxury, Professional, Nostalgic, Playful, Mysterious"
}

Rules:
- Write ALL captions and platform copy in ${langName}. Hashtags stay in English (Latin script).
- Tone MUST match the image's mood. No generic filler.
- Each "captions.<style>" array MUST have exactly 5 items.
- Scores are integers 0-100. Be honest.
${regenerateNonce ? `- Regenerate with fresh angles. Variation seed: ${regenerateNonce}` : ""}
`;
}

async function runAI(dataUrl: string, language: Language, regenerateNonce?: string): Promise<AIResult> {
  const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
  const raw = await callGateway({
    json: true,
    temperature: regenerateNonce ? 1.0 : 0.85,
    messages: [
      { role: "system", content: "You return strictly valid JSON. No prose, no markdown fences." },
      {
        role: "user",
        content: [
          { type: "text", text: buildPrompt(language, regenerateNonce) },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
  });
  const parsed = safeJsonParse<AIResult>(raw);
  if (!parsed || !parsed.captions || !parsed.analysis) {
    throw new Error("AI returned an unexpected response. Please try again.");
  }
  return parsed;
}

// ─── Server functions ────────────────────────────────────────────────────────

export const analyzeAndGenerate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      file_name: z.string().optional(),
      file_size: z.number().int().nonnegative().optional(),
      language: z.enum(LANGUAGES).default("en"),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    if (!data.storage_path.startsWith(`${userId}/`)) {
      throw new Error("Forbidden storage path");
    }

    const dataUrl = await fileToDataUrl(data.storage_path);
    const ai = await runAI(dataUrl, data.language);

    const { data: signed } = await supabase.storage
      .from("uploads")
      .createSignedUrl(data.storage_path, 60 * 60 * 6);

    const { data: imgRow, error: imgErr } = await (supabase as any)
      .from("images")
      .insert({
        user_id: userId,
        storage_path: data.storage_path,
        public_url: signed?.signedUrl ?? "",
        file_name: data.file_name ?? null,
        file_size: data.file_size ?? null,
        analysis: ai.analysis,
      })
      .select("id, created_at")
      .single();
    if (imgErr) throw imgErr;

    const { data: genRow, error: genErr } = await (supabase as any)
      .from("generations")
      .insert({
        user_id: userId,
        image_id: imgRow.id,
        language: data.language,
        captions: ai.captions,
        hashtags: ai.hashtags,
        platforms: ai.platforms,
        viral_score: ai.viral_score,
        creativity_score: ai.creativity_score,
        engagement_score: ai.engagement_score,
        emotion: ai.emotion,
      })
      .select("id, created_at")
      .single();
    if (genErr) throw genErr;

    await (supabase as any).from("events").insert({
      user_id: userId,
      event_type: "generate",
      payload: { language: data.language, viral_score: ai.viral_score },
    });

    return {
      image_id: imgRow.id as string,
      generation_id: genRow.id as string,
      signed_url: signed?.signedUrl ?? "",
      result: ai,
    };
  });

export const regenerate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      image_id: z.string().uuid(),
      language: z.enum(LANGUAGES).default("en"),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: img, error } = await (supabase as any)
      .from("images")
      .select("id, storage_path, user_id")
      .eq("id", data.image_id)
      .single();
    if (error || !img) throw new Error("Image not found");
    if (img.user_id !== userId) throw new Error("Forbidden");

    const dataUrl = await fileToDataUrl(img.storage_path);
    const ai = await runAI(dataUrl, data.language, crypto.randomUUID());

    const { data: genRow, error: genErr } = await (supabase as any)
      .from("generations")
      .insert({
        user_id: userId,
        image_id: img.id,
        language: data.language,
        captions: ai.captions,
        hashtags: ai.hashtags,
        platforms: ai.platforms,
        viral_score: ai.viral_score,
        creativity_score: ai.creativity_score,
        engagement_score: ai.engagement_score,
        emotion: ai.emotion,
      })
      .select("id, created_at")
      .single();
    if (genErr) throw genErr;

    await (supabase as any).from("events").insert({
      user_id: userId,
      event_type: "regenerate",
      payload: { image_id: img.id, language: data.language },
    });

    return { generation_id: genRow.id as string, result: ai };
  });

export const getSignedUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ storage_path: z.string() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const { data: signed } = await supabase.storage
      .from("uploads")
      .createSignedUrl(data.storage_path, 60 * 60);
    return { url: signed?.signedUrl ?? "" };
  });

export const listHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: images } = await (supabase as any)
      .from("images")
      .select("id, storage_path, public_url, file_name, created_at, analysis")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    const ids = (images ?? []).map((i: any) => i.id);
    const { data: gens } = ids.length
      ? await (supabase as any)
          .from("generations")
          .select("id, image_id, language, viral_score, emotion, created_at")
          .in("image_id", ids)
          .order("created_at", { ascending: false })
      : { data: [] as any[] };
    return { images: images ?? [], generations: gens ?? [] };
  });

export const getGeneration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ image_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: img } = await (supabase as any)
      .from("images").select("*").eq("id", data.image_id).eq("user_id", userId).single();
    if (!img) throw new Error("Not found");
    const { data: gens } = await (supabase as any)
      .from("generations").select("*")
      .eq("image_id", data.image_id).order("created_at", { ascending: false });
    const { data: signed } = await supabase.storage
      .from("uploads").createSignedUrl(img.storage_path, 60 * 60);
    return { image: img, generations: gens ?? [], signed_url: signed?.signedUrl ?? "" };
  });

export const saveCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      generation_id: z.string().uuid().optional(),
      image_id: z.string().uuid().optional(),
      style: z.string().min(1).max(50),
      platform: z.string().optional(),
      caption_text: z.string().min(1).max(2000),
      hashtags: z.string().max(2000).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await (supabase as any)
      .from("saved_captions")
      .insert({ user_id: userId, ...data })
      .select("id").single();
    if (error) throw error;
    return { id: row.id as string };
  });

export const listSaved = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data } = await (supabase as any)
      .from("saved_captions").select("*").eq("user_id", userId)
      .order("created_at", { ascending: false }).limit(100);
    return { saved: data ?? [] };
  });

export const deleteSaved = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await (supabase as any).from("saved_captions").delete().eq("id", data.id).eq("user_id", userId);
    return { ok: true };
  });

export const deleteImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ image_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: img } = await (supabase as any).from("images")
      .select("storage_path,user_id").eq("id", data.image_id).single();
    if (!img || img.user_id !== userId) throw new Error("Forbidden");
    await supabase.storage.from("uploads").remove([img.storage_path]);
    await (supabase as any).from("images").delete().eq("id", data.image_id);
    return { ok: true };
  });

export const dashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { count: total_uploads } = await (supabase as any)
      .from("images").select("id", { count: "exact", head: true }).eq("user_id", userId);
    const { count: total_generations } = await (supabase as any)
      .from("generations").select("id", { count: "exact", head: true }).eq("user_id", userId);
    const { count: total_saved } = await (supabase as any)
      .from("saved_captions").select("id", { count: "exact", head: true }).eq("user_id", userId);
    const { data: gens } = await (supabase as any)
      .from("generations").select("viral_score, emotion, created_at, language")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(200);
    return {
      total_uploads: total_uploads ?? 0,
      total_generations: total_generations ?? 0,
      total_saved: total_saved ?? 0,
      generations: gens ?? [],
    };
  });
