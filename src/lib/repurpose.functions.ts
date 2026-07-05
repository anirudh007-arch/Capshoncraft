import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type RepurposeResult = {
  instagram: string;
  linkedin: string;
  twitter: string;
  threads: string;
  facebook: string;
  youtube_description: string;
  blog_intro: string;
};

async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`;
}

export const repurposeContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      base_caption: z.string().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const url = await fileToDataUrl(data.storage_path);
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const raw = await callGateway({
      json: true, temperature: 0.85,
      messages: [
        { role: "system", content: "You return strictly valid JSON." },
        { role: "user", content: [
          { type: "text", text: `Repurpose this single image into 7 platform-native posts. Return ONE JSON object with these keys exactly:
{
  "instagram":           "punchy IG caption + 5-8 inline hashtags",
  "linkedin":            "professional 3-6 line LinkedIn post, story-driven, no hashtag spam (max 3)",
  "twitter":             "<=240 chars X post, single thought",
  "threads":             "casual 2-3 sentence Threads post, no hashtags",
  "facebook":            "warm 2-4 sentence FB post with one question",
  "youtube_description": "60-100 word YouTube description with a hook line + 3 timestamp ideas + 5 tags",
  "blog_intro":          "120-180 word blog post intro paragraph based on the image"
}
${data.base_caption ? `Use this caption as starting context: """${data.base_caption.slice(0, 600)}"""` : ""}` },
          { type: "image_url", image_url: { url } },
        ] },
      ],
    });
    const result = safeJsonParse<RepurposeResult>(raw);
    if (!result) throw new Error("AI returned an unexpected response.");
    await (supabase as any).from("events").insert({ user_id: userId, event_type: "repurpose_generated", payload: {} });
    return { result };
  });
