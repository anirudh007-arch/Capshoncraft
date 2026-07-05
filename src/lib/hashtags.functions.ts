import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { personaSystem, type PersonaId } from "./persona";

export type HashtagIntel = {
  trending: string[];
  niche: string[];
  high_reach: string[];
  best_combo: string[];
};

export type PostingPlan = {
  best_posting_times: { platform: string; time: string; why: string }[];
  audience: { who: string; age_range: string; interests: string[] };
  cta_recommendations: string[];
};

async function jsonAI<T>(prompt: string, imageUrl?: string, system?: string): Promise<T> {
  const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
  const content: any[] = [{ type: "text", text: prompt }];
  if (imageUrl) content.push({ type: "image_url", image_url: { url: imageUrl } });
  const raw = await callGateway({
    json: true,
    temperature: 0.85,
    messages: [
      { role: "system", content: `You return strictly valid JSON. No prose, no markdown fences.${system ? `\nPersona context: ${system}` : ""}` },
      { role: "user", content },
    ],
  });
  const parsed = safeJsonParse<T>(raw);
  if (!parsed) throw new Error("AI returned an unexpected response. Please try again.");
  return parsed;
}

async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`;
}

const PERSONAS = ["default","entrepreneur","creator","influencer","student","coach","photographer","business"] as const;

export const generateHashtagIntel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      persona: z.enum(PERSONAS).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const url = await fileToDataUrl(data.storage_path);
    const sys = personaSystem(data.persona as PersonaId);
    const prompt = `Analyze the attached image and produce hashtag intelligence for maximum reach + relevance. Return ONE JSON object:
{
  "trending":   ["10 trending right-now hashtags with #"],
  "niche":      ["10 niche/community hashtags with #"],
  "high_reach": ["10 broad high-reach hashtags with #"],
  "best_combo": ["the 12-15 strongest mix to actually paste under the post"]
}
Rules: real hashtags only, no spaces inside tags, lowercase preferred, no duplicates across buckets.`;
    const result = await jsonAI<HashtagIntel>(prompt, url, sys);
    await (supabase as any).from("events").insert({ user_id: userId, event_type: "hashtag_generated", payload: {} });
    return { result };
  });

export const generatePostingPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      persona: z.enum(PERSONAS).optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const url = await fileToDataUrl(data.storage_path);
    const sys = personaSystem(data.persona as PersonaId);
    const prompt = `Analyze the attached image and give a posting strategy. Return ONE JSON object:
{
  "best_posting_times": [
    { "platform": "Instagram", "time": "Tue 7-9pm local", "why": "..." },
    { "platform": "LinkedIn",  "time": "...",            "why": "..." },
    { "platform": "TikTok",    "time": "...",            "why": "..." },
    { "platform": "X",         "time": "...",            "why": "..." }
  ],
  "audience": { "who": "1-sentence persona", "age_range": "e.g. 22-34", "interests": ["6 interests"] },
  "cta_recommendations": ["6 concrete CTAs tailored to this image and audience"]
}`;
    const result = await jsonAI<PostingPlan>(prompt, url, sys);
    return { result };
  });
