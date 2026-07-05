import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type StickerStyle = "classic" | "meme" | "funny" | "whatsapp" | "telegram" | "instagram";

const STYLE_PROMPT: Record<StickerStyle, string> = {
  classic:   "Turn the subject of this image into a clean die-cut sticker with a thick white outline, vibrant saturated colors, bold cartoon shading, on a solid pure white background. Center the subject, no text.",
  meme:      "Turn this image into a meme-style sticker: exaggerated cartoon outline, glossy highlights, expressive face, thick black outline, solid pure white background, leave space at top and bottom for caption text.",
  funny:     "Turn this image into a hilarious cartoon sticker, googly eyes, exaggerated proportions, big cartoon smile, sticker-style thick white border, solid pure white background.",
  whatsapp:  "Convert this image into a 512x512 WhatsApp-ready sticker: clean cartoon vector look, thick white outline, transparent-ready solid pure white background, centered subject, no text.",
  telegram:  "Convert this image into a 512x512 Telegram-ready sticker: smooth vector cartoon look, soft pastel color palette, clean white outline, solid pure white background, centered subject, expressive pose, no text.",
  instagram: "Convert this image into a square Instagram Story-style sticker: bold modern flat illustration, neon outline glow, vibrant gradient fill, solid pure white background, centered subject, designed to overlay on stories, no text.",
};

const STYLES = ["classic","meme","funny","whatsapp","telegram","instagram"] as const;

async function generateOne(prompt: string, sourceDataUrl: string): Promise<string> {
  // Use Google's native Gemini generateContent endpoint for image generation/editing.
  // (Gemini's OpenAI-compatible /chat/completions layer does not support
  // image-output models like gemini-2.5-flash-image — it 400s on them — so
  // this must go through the native REST API instead.)
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");

  const match = /^data:([^;]+);base64,(.*)$/.exec(sourceDataUrl);
  if (!match) throw new Error("Invalid source image data");
  const [, mimeType, base64Data] = match;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
    },
  );
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("Rate limited — try again shortly.");
    if (res.status === 402) throw new Error("Gemini API quota/billing issue. Check your Google AI Studio usage and billing.");
    throw new Error(`Image gen failed (${res.status}): ${t.slice(0, 200)}`);
  }
  const data = await res.json();
  const parts: any[] = data?.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((p) => p?.inlineData || p?.inline_data);
  const inline = imagePart?.inlineData ?? imagePart?.inline_data;
  if (!inline?.data) throw new Error("AI did not return an image");
  const outMime = inline.mimeType ?? inline.mime_type ?? "image/png";
  return `data:${outMime};base64,${inline.data}`;
}

async function downloadDataUrl(storagePath: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage.from("uploads").download(storagePath);
  if (error || !data) throw new Error("Could not load image from storage");
  const buf = Buffer.from(await data.arrayBuffer());
  return `data:${data.type || "image/jpeg"};base64,${buf.toString("base64")}`;
}

export const generateSticker = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      storage_path: z.string().min(1),
      style: z.enum(STYLES),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId, supabase } = context;
    if (!data.storage_path.startsWith(`${userId}/`)) throw new Error("Forbidden");
    const source = await downloadDataUrl(data.storage_path);
    const url = await generateOne(STYLE_PROMPT[data.style], source);

    // Suggested sticker captions (separate cheap call)
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const raw = await callGateway({
      json: true,
      temperature: 1.0,
      messages: [
        { role: "system", content: "You return JSON only." },
        {
          role: "user",
          content: [
            { type: "text", text: `Generate 6 short, punchy sticker captions (max 4 words each, emoji-friendly) for a ${data.style} sticker based on this image. Return { "captions": ["...","...","...","...","...","..."] }` },
            { type: "image_url", image_url: { url: source } },
          ],
        },
      ],
    });
    const ideas = safeJsonParse<{ captions: string[] }>(raw)?.captions ?? [];

    await (supabase as any).from("events").insert({
      user_id: userId,
      event_type: "sticker_created",
      payload: { style: data.style },
    });

    return { image_data_url: url, captions: ideas.slice(0, 6), style: data.style };
  });
