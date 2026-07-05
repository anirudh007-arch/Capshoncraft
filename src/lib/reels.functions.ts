import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ReelResult = {
  analysis: {
    key_moments: string[];
    emotional_peaks: string[];
    scene_changes: string[];
    subject_focus: string;
    visual_quality: string;
    story_flow: string;
  };
  reel: {
    title: string;
    concept: string;
    recommended_duration_seconds: number;
    hook: string;
    best_scene_order: { order: number; scene: string; reason: string }[];
    transitions: { between: string; type: string; why: string }[];
    text_overlays: { timestamp: string; text: string; style: string }[];
    subtitles: { timestamp: string; line: string }[];
    music: { song_name: string; artist: string; segment: string; why: string }[];
    viral_potential_score: number;
  };
  voiceover_script?: string;
  scene_breakdown?: { time: string; description: string; emotion: string }[];
  subtitle_flow?: { time: string; line: string; highlight: string[] }[];
  scores?: { viral_potential: number; watch_time_potential: number; shareability: number };
  editing_instructions: { timestamp: string; action: string }[];
  effects: {
    zoom: { timestamp: string; note: string }[];
    slow_motion: { timestamp: string; note: string }[];
    speed_ramp: { timestamp: string; note: string }[];
    beat_sync: { timestamp: string; note: string }[];
    cinematic: { timestamp: string; note: string }[];
  };
  platform_optimizations: {
    instagram_reels: { duration_seconds: number; aspect_ratio: string; tips: string[]; hashtags: string[] };
    tiktok: { duration_seconds: number; aspect_ratio: string; tips: string[]; hashtags: string[] };
    youtube_shorts: { duration_seconds: number; aspect_ratio: string; tips: string[]; tags: string[] };
  };
  retention_strategy: string[];
};

async function filesToDataUrls(paths: string[]): Promise<string[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const out: string[] = [];
  for (const p of paths) {
    const { data, error } = await supabaseAdmin.storage.from("uploads").download(p);
    if (error || !data) throw new Error(`Could not load ${p}`);
    const buf = Buffer.from(await data.arrayBuffer());
    out.push(`data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`);
  }
  return out;
}

const PROMPT = `You are an expert video editor, reel strategist, motion designer, and social-media growth expert.

You will see an ordered sequence of frames/images from a creator's footage (treat them as scenes in chronological order). Analyze them deeply: key moments, emotional peaks, scene changes, subject focus, visual quality, story flow.

Then produce a complete reel plan. Use REALISTIC timestamps (MM:SS or SS:FF) that fit within the recommended duration. Use real, well-known songs only.

Return ONE strict JSON object (no prose, no fences) with EXACTLY this shape:

{
  "analysis": {
    "key_moments": ["3-6 short bullets"],
    "emotional_peaks": ["2-4 peaks"],
    "scene_changes": ["one per detected change"],
    "subject_focus": "string",
    "visual_quality": "string",
    "story_flow": "1-2 sentences"
  },
  "reel": {
    "title": "string",
    "concept": "1-2 sentences",
    "recommended_duration_seconds": 7-45,
    "hook": "first 3 seconds script",
    "best_scene_order": [{ "order": 1, "scene": "string", "reason": "string" }],
    "transitions": [{ "between": "Scene 1 → 2", "type": "string", "why": "string" }],
    "text_overlays": [{ "timestamp": "00:02", "text": "string", "style": "string" }],
    "subtitles": [{ "timestamp": "00:00-00:03", "line": "string" }],
    "music": [{ "song_name": "string", "artist": "string", "segment": "intro|chorus|drop|outro", "why": "string" }],
    "viral_potential_score": 0-100
  },
  "voiceover_script": "30-90 second word-for-word voiceover script with natural pauses (use … for beats)",
  "scene_breakdown": [{ "time": "00:00-00:03", "description": "...", "emotion": "..." }],
  "subtitle_flow":   [{ "time": "00:00-00:03", "line": "subtitle text", "highlight": ["2-3 keywords to emphasize"] }],
  "scores": { "viral_potential": 0-100, "watch_time_potential": 0-100, "shareability": 0-100 },
  "editing_instructions": [{ "timestamp": "00:00", "action": "string" }],
  "effects": {
    "zoom":        [{ "timestamp": "00:00", "note": "string" }],
    "slow_motion": [{ "timestamp": "00:00", "note": "string" }],
    "speed_ramp":  [{ "timestamp": "00:00", "note": "string" }],
    "beat_sync":   [{ "timestamp": "00:00", "note": "string" }],
    "cinematic":   [{ "timestamp": "00:00", "note": "string" }]
  },
  "platform_optimizations": {
    "instagram_reels": { "duration_seconds": 0, "aspect_ratio": "9:16", "tips": ["..."], "hashtags": ["#..."] },
    "tiktok":          { "duration_seconds": 0, "aspect_ratio": "9:16", "tips": ["..."], "hashtags": ["#..."] },
    "youtube_shorts":  { "duration_seconds": 0, "aspect_ratio": "9:16", "tips": ["..."], "tags": ["..."] }
  },
  "retention_strategy": ["3-6 concrete tactics for hook, mid-roll, and loop"]
}

Prioritize engagement and retention. Be specific, not generic.`;

async function runReelAI(dataUrls: string[]): Promise<ReelResult> {
  const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
  const raw = await callGateway({
    json: true,
    temperature: 0.85,
    messages: [
      { role: "system", content: "You return strictly valid JSON. No prose, no markdown fences." },
      {
        role: "user",
        content: [
          { type: "text", text: PROMPT },
          ...dataUrls.map((url) => ({ type: "image_url" as const, image_url: { url } })),
        ],
      },
    ],
  });
  const parsed = safeJsonParse<ReelResult>(raw);
  if (!parsed || !parsed.reel || !parsed.analysis) {
    throw new Error("AI returned an unexpected response. Please try again.");
  }
  return parsed;
}

export const analyzeReel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ storage_paths: z.array(z.string().min(1)).min(1).max(10) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    for (const p of data.storage_paths) {
      if (!p.startsWith(`${userId}/`)) throw new Error("Forbidden storage path");
    }
    const urls = await filesToDataUrls(data.storage_paths);
    const result = await runReelAI(urls);
    await (supabase as any).from("events").insert({
      user_id: userId, event_type: "reel_created", payload: { count: data.storage_paths.length },
    });
    return { result };
  });
