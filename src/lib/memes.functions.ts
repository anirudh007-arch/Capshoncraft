import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type MemeResult = {
  captions: string[];
  relatable: string[];
  viral: string[];
  roast: string[];
};

async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`;
}

export const generateMemes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ storage_path: z.string().min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const url = await fileToDataUrl(data.storage_path);
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const raw = await callGateway({
      json: true, temperature: 1.0,
      messages: [
        { role: "system", content: "You return strictly valid JSON. Be funny, never offensive, never punch down." },
        { role: "user", content: [
          { type: "text", text: `Generate meme text for the attached image. Return ONE JSON object:
{
  "captions":  ["8 short top-text/bottom-text meme captions"],
  "relatable": ["8 relatable / 'me when…' style memes"],
  "viral":     ["8 high-shareability internet-culture style memes"],
  "roast":     ["8 playful self-roast memes — never mean-spirited"]
}
Each item max 90 chars. No hashtags, no emojis unless they're the joke.` },
          { type: "image_url", image_url: { url } },
        ] },
      ],
    });
    const result = safeJsonParse<MemeResult>(raw);
    if (!result) throw new Error("AI returned an unexpected response.");
    await (supabase as any).from("events").insert({ user_id: userId, event_type: "meme_created", payload: {} });
    return { result };
  });
