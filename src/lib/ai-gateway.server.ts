// Server-only Google Gemini helper, using Gemini's NATIVE generateContent endpoint.
// (Not the OpenAI-compatible shim — new "AQ." AI Studio auth keys are unreliable
// against /v1beta/openai/chat/completions as of mid-2026. The native endpoint
// is the stable, first-class surface and works fine with both AIza and AQ keys.)

const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export type GatewayMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<
    | { type: "text"; text: string }
    | { type: "image_url"; image_url: { url: string } }
  >;
};

type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

/** Split a "data:image/jpeg;base64,xxxx" URL into mime type + raw base64. */
function parseDataUrl(url: string): { mimeType: string; data: string } {
  const match = url.match(/^data:([^;]+);base64,(.*)$/s);
  if (!match) {
    // Fall back to a sane default rather than throwing on unexpected input
    return { mimeType: "image/jpeg", data: url };
  }
  return { mimeType: match[1], data: match[2] };
}

/** Convert our OpenAI-style messages into Gemini's { role, parts } contents,
 *  pulling any "system" message out separately since Gemini takes it as its
 *  own top-level field rather than a message in the array. */
function toGeminiRequest(messages: GatewayMessage[]) {
  let systemInstruction: { parts: GeminiPart[] } | undefined;
  const contents: Array<{ role: "user" | "model"; parts: GeminiPart[] }> = [];

  for (const msg of messages) {
    const parts: GeminiPart[] = (
      typeof msg.content === "string"
        ? [{ text: msg.content }]
        : msg.content.map((block) =>
            block.type === "text"
              ? { text: block.text }
              : (() => {
                  const { mimeType, data } = parseDataUrl(block.image_url.url);
                  return { inline_data: { mime_type: mimeType, data } };
                })(),
          )
    );

    if (msg.role === "system") {
      systemInstruction = { parts: [...(systemInstruction?.parts ?? []), ...parts] };
      continue;
    }

    contents.push({ role: msg.role === "assistant" ? "model" : "user", parts });
  }

  return { contents, systemInstruction };
}

export async function callGateway(opts: {
  model?: string;
  messages: GatewayMessage[];
  json?: boolean;
  temperature?: number;
}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not configured");

  const model = opts.model ?? "gemini-2.5-flash";
  const { contents, systemInstruction } = toGeminiRequest(opts.messages);

  const res = await fetch(`${API_BASE}/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      // Header auth (rather than the ?key= query param) works for both legacy
      // AIza keys and the new AQ. auth keys on this native endpoint.
      "x-goog-api-key": key,
    },
    body: JSON.stringify({
      contents,
      ...(systemInstruction ? { systemInstruction } : {}),
      generationConfig: {
        temperature: opts.temperature ?? 0.85,
        ...(opts.json ? { responseMimeType: "application/json" } : {}),
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("AI rate limit reached — please wait a moment and try again.");
    if (res.status === 402) throw new Error("Gemini API quota/billing issue. Check your Google AI Studio usage and billing.");
    if (res.status === 401 || res.status === 403) throw new Error(`Gemini API key was rejected (${res.status}). Check GEMINI_API_KEY in your environment.`);
    throw new Error(`AI gateway error (${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json().catch(() => null);
  if (!data) throw new Error("AI gateway returned an unparseable response");

  const candidate = data?.candidates?.[0];
  const finishReason = candidate?.finishReason;
  if (finishReason && finishReason !== "STOP") {
    // e.g. SAFETY, MAX_TOKENS, RECITATION — surface something readable instead
    // of silently returning an empty string.
    if (finishReason === "SAFETY") throw new Error("Gemini blocked this request for safety reasons.");
  }

  const content: string = (candidate?.content?.parts ?? [])
    .map((p: { text?: string }) => p.text ?? "")
    .join("");

  return content;
}

export function safeJsonParse<T = unknown>(raw: string): T | null {
  if (!raw) return null;
  // Strip code-fence wrappers some models add
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try { return JSON.parse(cleaned) as T; } catch {}
  // Try to locate the first {...} or [...] block
  const match = cleaned.match(/[{\[][\s\S]*[}\]]/);
  if (match) { try { return JSON.parse(match[0]) as T; } catch {} }
  return null;
}