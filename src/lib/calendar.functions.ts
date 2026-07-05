import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type CalendarDay = {
  day: number;
  date: string;
  theme: string;
  format: string;
  caption: string;
  hashtags: string[];
};

export type CalendarResult = { days: CalendarDay[]; summary: string };

async function fileToDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`;
}

export const generateCalendar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      days: z.union([z.literal(7), z.literal(14), z.literal(30)]).default(7),
      niche: z.string().optional(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const url = await fileToDataUrl(data.storage_path);
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const today = new Date().toISOString().slice(0, 10);
    const raw = await callGateway({
      json: true, temperature: 0.9,
      messages: [
        { role: "system", content: "You return strictly valid JSON." },
        { role: "user", content: [
          { type: "text", text: `Use the attached image as the creator's anchor content. Build a ${data.days}-day content plan starting ${today}${data.niche ? ` for niche: ${data.niche}` : ""}. Return ONE JSON object:
{
  "summary": "1-sentence plan thesis",
  "days": [
    {
      "day": 1, "date": "YYYY-MM-DD",
      "theme": "topic for the day",
      "format": "Reel | Carousel | Story | Static post | LinkedIn long-form | Thread",
      "caption": "post-ready caption",
      "hashtags": ["6-10 hashtags with #"]
    }
  ]
}
Make formats varied. Don't repeat themes. Days must be exactly ${data.days}.` },
          { type: "image_url", image_url: { url } },
        ] },
      ],
    });
    const result = safeJsonParse<CalendarResult>(raw);
    if (!result || !Array.isArray(result.days)) throw new Error("AI returned an unexpected response.");
    await (supabase as any).from("events").insert({ user_id: userId, event_type: "calendar_generated", payload: { days: data.days } });
    return { result };
  });
