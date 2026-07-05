// Client-safe persona presets used across captions, music, hashtags, strategy.
export type PersonaId =
  | "default"
  | "entrepreneur"
  | "creator"
  | "influencer"
  | "student"
  | "coach"
  | "photographer"
  | "business";

export const PERSONAS: { id: PersonaId; label: string; emoji: string; system: string }[] = [
  { id: "default",      label: "No persona",   emoji: "🌐", system: "" },
  { id: "entrepreneur", label: "Entrepreneur", emoji: "🚀", system: "Audience expects business insight, growth, decision-making, candid lessons. Confident, concise, value-dense. CTA = newsletter / DM / link in bio." },
  { id: "creator",      label: "Creator",      emoji: "🎨", system: "Audience expects creative process, behind-the-scenes, taste. Playful, personable, story-led. CTA = follow / save / share." },
  { id: "influencer",   label: "Influencer",   emoji: "💫", system: "Audience expects aesthetic, lifestyle, aspiration. Warm, intimate, scroll-stopping. CTA = comment / tag a friend / save." },
  { id: "student",      label: "Student",      emoji: "🎓", system: "Audience expects relatable, motivating, learning-in-public energy. Honest, casual, optimistic. CTA = save / share with a friend." },
  { id: "coach",        label: "Coach",        emoji: "🧠", system: "Audience expects transformation, frameworks, mindset. Direct, encouraging, structured. CTA = book a call / join program." },
  { id: "photographer", label: "Photographer", emoji: "📷", system: "Audience expects craft, light, story behind the shot, gear/process. Visual, sensory, restrained. CTA = print / collab / portfolio link." },
  { id: "business",     label: "Business",     emoji: "🏢", system: "Audience expects product, results, social proof, offers. Professional, benefits-led, trustworthy. CTA = shop / learn more / contact us." },
];

export function personaSystem(id?: PersonaId | null): string {
  if (!id || id === "default") return "";
  return PERSONAS.find((p) => p.id === id)?.system ?? "";
}
