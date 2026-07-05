import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// ─── Types ────────────────────────────────────────────────────────────────
export type ContentScore = {
  virality: number;
  engagement: number;
  emotion: number;
  storytelling: number;
  brand: number;
  summary: string;
};

export type RemixStyle =
  | "viral" | "storytelling" | "professional" | "linkedin" | "instagram"
  | "motivational" | "funny" | "luxury" | "emotional" | "genz";


export type StudioPlatform =
  | "instagram" | "linkedin" | "facebook" | "x" | "threads";

export type CarouselSlide = {
  role: "Hook" | "Problem" | "Insight" | "Solution" | "CTA";
  title: string;
  body: string;
};

export type CarouselResult = {
  topic: string;
  slides: CarouselSlide[];
  hashtags: string[];
};

// ─── Helpers ──────────────────────────────────────────────────────────────
async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  const mime = data.type || "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

async function jsonAI<T>(opts: {
  prompt: string;
  imageUrl?: string;
  temperature?: number;
}): Promise<T> {
  const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
  const content: any[] = [{ type: "text", text: opts.prompt }];
  if (opts.imageUrl) content.push({ type: "image_url", image_url: { url: opts.imageUrl } });
  const raw = await callGateway({
    json: true,
    temperature: opts.temperature ?? 0.85,
    messages: [
      { role: "system", content: "You return strictly valid JSON. No prose, no markdown fences." },
      { role: "user", content },
    ],
  });
  const parsed = safeJsonParse<T>(raw);
  if (!parsed) throw new Error("AI returned an unexpected response. Please try again.");
  return parsed;
}

// ─── Content Score ────────────────────────────────────────────────────────
export const scoreContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      caption: z.string().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const dataUrl = await fileToDataUrl(data.storage_path);
    const prompt = `You are a viral social-media analyst. Score the attached image${data.caption ? " + caption" : ""} on 5 dimensions, 0-100 integers. Return ONE JSON object: { "virality": int, "engagement": int, "emotion": int, "storytelling": int, "brand": int, "summary": "1 sentence on why" }.${data.caption ? `\n\nCaption: """${data.caption.slice(0, 600)}"""` : ""}`;
    const result = await jsonAI<ContentScore>({ prompt, imageUrl: dataUrl, temperature: 0.5 });
    return { result };
  });

// ─── Caption Remix ────────────────────────────────────────────────────────
const REMIX_STYLES = ["viral","storytelling","professional","linkedin","instagram","motivational","funny","luxury","emotional","genz"] as const;
const REMIX_LABEL: Record<RemixStyle, string> = {
  viral:        "more viral — punchy hook, scroll-stopping, pattern-interrupt opener, optional CTA",
  storytelling: "more storytelling — narrative arc, opening scene, tension, payoff, sensory detail",
  professional: "more professional — polished, authoritative, story-driven, no slang",
  linkedin:     "LinkedIn-native — 3-6 short lines, line breaks for skimmability, value-led, max 3 inline hashtags",
  instagram:    "Instagram-native — emoji-friendly, strong hook line, 1-3 short paragraphs",
  motivational: "more motivational — inspirational, action-oriented, lifting, single big idea",
  funny:        "more funny — witty, relatable, playful, light emoji ok",
  luxury:       "more luxury — aspirational, elegant, refined vocabulary, understated confidence",
  emotional:    "more emotional — heartfelt, vulnerable, evocative imagery, sensory words",
  genz:         "more Gen Z — lowercase, irony, current slang, short lines, no corporate tone",
};

export const remixCaption = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      caption: z.string().min(1).max(2000),
      style: z.enum(REMIX_STYLES),
      language: z.string().default("en"),
      image_context: z.string().optional(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const prompt = `Rewrite the following social caption to be ${REMIX_LABEL[data.style]}. Keep the language (${data.language}). Return ONE JSON object: { "variants": ["v1", "v2", "v3"] } — exactly 3 distinct rewrites.${data.image_context ? `\n\nImage context: ${data.image_context}` : ""}\n\nOriginal caption:\n"""${data.caption}"""`;
    const result = await jsonAI<{ variants: string[] }>({ prompt, temperature: 0.95 });
    return { variants: (result.variants ?? []).slice(0, 3) };
  });

// ─── Platform Optimizer ───────────────────────────────────────────────────
const PLATFORMS = ["instagram", "linkedin", "facebook", "x", "threads"] as const;
const PLATFORM_GUIDE: Record<StudioPlatform, string> = {
  instagram: "Instagram — emoji-friendly, 1-3 short paragraphs, hook in first line, 5-10 hashtags appended.",
  linkedin: "LinkedIn — professional, story-driven, 3-6 short lines, line breaks for skimmability, no hashtag spam (max 3 inline).",
  facebook: "Facebook — warm, conversational, 2-4 sentences, ask a question to invite comments.",
  x: "X / Twitter — under 240 chars total, punchy single thought, max 2 hashtags.",
  threads: "Threads — casual, lowercase first letter ok, short and witty, 2-3 sentences max, no hashtags.",
};

export const optimizeForPlatform = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      caption: z.string().min(1).max(2000),
      platform: z.enum(PLATFORMS),
      language: z.string().default("en"),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const prompt = `Rewrite this caption optimized for ${PLATFORM_GUIDE[data.platform]} Keep language ${data.language}. Return ONE JSON object: { "caption": "the rewritten caption" }.\n\nOriginal:\n"""${data.caption}"""`;
    const result = await jsonAI<{ caption: string }>({ prompt, temperature: 0.8 });
    return { caption: result.caption ?? "" };
  });

// ─── Carousel Generator ───────────────────────────────────────────────────
export const generateCarousel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      language: z.string().default("en"),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const dataUrl = await fileToDataUrl(data.storage_path);
    const prompt = `Analyze the attached image and design a 5-slide Instagram/LinkedIn carousel that uses its story. Return ONE JSON object in ${data.language}:

{
  "topic": "1-phrase topic",
  "slides": [
    { "role": "Hook",     "title": "≤8 words scroll-stopping headline", "body": "≤220 chars body" },
    { "role": "Problem",  "title": "...", "body": "..." },
    { "role": "Insight",  "title": "...", "body": "..." },
    { "role": "Solution", "title": "...", "body": "..." },
    { "role": "CTA",      "title": "...", "body": "..." }
  ],
  "hashtags": ["8 relevant hashtags with #"]
}

Be specific, never generic. Each slide must flow into the next.`;
    const result = await jsonAI<CarouselResult>({ prompt, imageUrl: dataUrl, temperature: 0.9 });
    await (supabase as any).from("events").insert({
      user_id: userId,
      event_type: "carousel_generated",
      payload: { topic: result.topic },
    });
    return { result };
  });

// ─── Studio dashboard counts (event-based) ────────────────────────────────
export const studioStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const count = async (event_type: string) => {
      const { count } = await (supabase as any)
        .from("events")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("event_type", event_type);
      return count ?? 0;
    };
    const [music, reels, stickers, carousels] = await Promise.all([
      count("music_generated"),
      count("reel_created"),
      count("sticker_created"),
      count("carousel_generated"),
    ]);
    return { music, reels, stickers, carousels };
  });
