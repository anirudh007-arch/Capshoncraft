import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type TrendsResult = {
  topics: { title: string; why: string }[];
  hashtags: string[];
  audio: { song: string; artist: string; why: string }[];
  formats: { name: string; description: string }[];
};

export const getTrends = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      niche: z.string().min(1).max(200),
      platform: z.enum(["instagram","tiktok","youtube","linkedin","x"]).default("instagram"),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const raw = await callGateway({
      json: true, temperature: 0.85,
      messages: [
        { role: "system", content: "You return strictly valid JSON. Use your latest trend knowledge — never invent fake songs or hashtags." },
        { role: "user", content: `Give a creator working in niche "${data.niche}" on ${data.platform} the most current trend intelligence you know. Return ONE JSON object:
{
  "topics":   [{ "title": "...", "why": "1 sentence" }, ... 6 items],
  "hashtags": ["12 trending hashtags with #"],
  "audio":    [{ "song": "...", "artist": "...", "why": "..." }, ... 6 items],
  "formats":  [{ "name": "e.g. POV / Voiceover talking head / Listicle carousel", "description": "..." }, ... 5 items]
}` },
      ],
    });
    const result = safeJsonParse<TrendsResult>(raw);
    if (!result) throw new Error("AI returned an unexpected response.");
    return { result };
  });
