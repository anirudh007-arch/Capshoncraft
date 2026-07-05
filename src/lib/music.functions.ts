import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type Song = {
  song_name: string;
  artist: string;
  language: string;
  mood_match_score: number;
  viral_potential_score: number;
  why_it_matches: string;
  best_use_case: string;
};

export type CaptionPairing = {
  caption: string;
  song: string;
  why: string;
};

export type MusicResult = {
  analysis: {
    main_subject: string;
    emotions: string[];
    mood: string;
    atmosphere: string;
    energy_level: number; // 1-10
    aesthetic: string;
    story: string;
    cultural_context: string;
    color_psychology: string;
    audience: string;
    platform_suitability: { instagram: number; tiktok: number; linkedin: number; x: number };
  };
  songs: {
    english: Song[];
    tamil: Song[];
    hindi: Song[];
    punjabi: Song[];
    telugu: Song[];
    malayalam: Song[];
  };
  best_overall: Song;
  trending: Song[];
  hidden_gems: Song[];
  buckets: {
    travel: Song[];
    romantic: Song[];
    motivational: Song[];
    cinematic: Song[];
  };
  caption_pairings: CaptionPairing[];
  playlist: {
    name: string;
    description: string;
    vibe: string;
  };
  intelligence: {
    mood_match: number;
    viral_potential: number;
    aesthetic_match: number;
    cinematic_match: number;
    emotional_match: number;
  };
};

async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  const mime = data.type || "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

const PROMPT = `You are a world-class music curator, social media strategist, and cultural trend analyst.

Analyze the attached image in extreme detail (main subject, emotions, mood, atmosphere, energy 1-10, visual aesthetic, story, cultural context, color psychology, audience, social media platform suitability).

Then recommend songs that GENUINELY match the image's emotion, story, aesthetics, energy, and likely audience. Never recommend songs randomly or solely because they are popular. Prioritize modern songs (2020-present) but include timeless classics when they are a significantly better fit. Use real, well-known songs and artists only — never invent tracks.

Return ONE JSON object (no prose, no markdown fences) with EXACTLY this shape:

{
  "analysis": {
    "main_subject": "string",
    "emotions": ["3-6 emotions"],
    "mood": "string",
    "atmosphere": "string",
    "energy_level": 1-10 integer,
    "aesthetic": "string",
    "story": "1-2 sentences",
    "cultural_context": "string",
    "color_psychology": "1-2 sentences",
    "audience": "string (demographic)",
    "platform_suitability": { "instagram": 0-100, "tiktok": 0-100, "linkedin": 0-100, "x": 0-100 }
  },
  "songs": {
    "english":   [8 songs],
    "tamil":     [8 songs],
    "hindi":     [8 songs],
    "punjabi":   [8 songs],
    "telugu":    [8 songs],
    "malayalam": [8 songs]
  },
  "best_overall": { single best song from any language },
  "trending":    [5 currently popular songs that fit],
  "hidden_gems": [5 underrated songs that perfectly fit],
  "buckets": {
    "travel":       [5 songs],
    "romantic":     [5 songs],
    "motivational": [5 songs],
    "cinematic":    [5 songs]
  },
  "caption_pairings": [
    { "caption": "...", "song": "Title — Artist", "why": "1 sentence" },
    ... 5 total
  ],
  "playlist": { "name": "string", "description": "1-2 sentences", "vibe": "string" },
  "intelligence": {
    "mood_match": 0-100, "viral_potential": 0-100,
    "aesthetic_match": 0-100, "cinematic_match": 0-100, "emotional_match": 0-100
  }
}

Each song object MUST be:
{
  "song_name": "string", "artist": "string",
  "language": "English|Tamil|Hindi|Punjabi|Telugu|Malayalam",
  "mood_match_score": 1-100, "viral_potential_score": 1-100,
  "why_it_matches": "1 sentence tying it to the image",
  "best_use_case": "Instagram Post | Instagram Reel | Story | LinkedIn Post | Travel | Love | Fitness | Aesthetic"
}

All scores are integers.`;

async function runMusicAI(dataUrl: string, nonce?: string): Promise<MusicResult> {
  const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
  const raw = await callGateway({
    json: true,
    temperature: nonce ? 1.0 : 0.85,
    messages: [
      { role: "system", content: "You return strictly valid JSON. No prose, no markdown fences." },
      {
        role: "user",
        content: [
          { type: "text", text: PROMPT + (nonce ? `\nVariation seed: ${nonce}` : "") },
          { type: "image_url", image_url: { url: dataUrl } },
        ],
      },
    ],
  });
  const parsed = safeJsonParse<MusicResult>(raw);
  if (!parsed || !parsed.analysis || !parsed.songs) {
    throw new Error("AI returned an unexpected response. Please try again.");
  }
  return parsed;
}

export const analyzeMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ storage_path: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden storage path");
    const dataUrl = await fileToDataUrl(data.storage_path);
    const result = await runMusicAI(dataUrl);
    await (supabase as any).from("events").insert({
      user_id: userId, event_type: "music_generated", payload: { path: data.storage_path },
    });
    return { result };
  });

export const regenerateMusic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ storage_path: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden storage path");
    const dataUrl = await fileToDataUrl(data.storage_path);
    const result = await runMusicAI(dataUrl, crypto.randomUUID());
    return { result };
  });
