import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { personaSystem, type PersonaId } from "./persona";

export type ToolkitResult = {
  bios: string[];
  usernames: string[];
  ctas: string[];
  content_pillars: { pillar: string; description: string }[];
  niche_suggestions: string[];
};

const PERSONAS = ["default","entrepreneur","creator","influencer","student","coach","photographer","business"] as const;

export const generateToolkit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({
      niche: z.string().min(1).max(200),
      persona: z.enum(PERSONAS).optional(),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const sys = personaSystem(data.persona as PersonaId);
    const { callGateway, safeJsonParse } = await import("./ai-gateway.server");
    const raw = await callGateway({
      json: true, temperature: 0.95,
      messages: [
        { role: "system", content: `You return strictly valid JSON.${sys ? ` Persona context: ${sys}` : ""}` },
        { role: "user", content: `Build an influencer toolkit for niche "${data.niche}". Return ONE JSON object:
{
  "bios":               ["6 Instagram-style bios under 150 chars each, emoji optional"],
  "usernames":          ["10 available-sounding handle ideas, lowercase, no spaces"],
  "ctas":               ["10 strong CTAs to drop in posts"],
  "content_pillars":    [{ "pillar": "name", "description": "1 sentence" }, ... 5 items],
  "niche_suggestions":  ["6 adjacent micro-niches to grow into"]
}` },
      ],
    });
    const result = safeJsonParse<ToolkitResult>(raw);
    if (!result) throw new Error("AI returned an unexpected response.");
    return { result };
  });
