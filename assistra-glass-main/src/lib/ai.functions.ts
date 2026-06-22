import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const DEFAULT_MODEL = "google/gemini-3-flash-preview";

type ChatMessage = { role: "system" | "user" | "assistant"; content: unknown };

async function callGateway(messages: ChatMessage[], model = DEFAULT_MODEL) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key,
    },
    body: JSON.stringify({ model, messages }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("Rate limit reached. Please try again shortly.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please add credits in workspace billing.");
    throw new Error(`AI gateway error ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return typeof content === "string" ? content : JSON.stringify(content);
}

const SYSTEM_PROMPT = `You are Nova AI, an expert customer support assistant. You provide:
- Clear, friendly, accurate answers
- Step-by-step troubleshooting when relevant
- Product guidance and best practices
- Concise summaries with markdown formatting (headings, bullets, code blocks)
- Follow-up suggestions where helpful

Always be context-aware across the full conversation. If asked about an uploaded document or image, use the provided extracted context.`;

export const chatCompletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { messages?: Array<{ role: string; content: string }> };
    if (!Array.isArray(i?.messages)) throw new Error("messages required");
    return { messages: i.messages };
  })
  .handler(async ({ data }) => {
    const messages: ChatMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...data.messages.map((m) => ({
        role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
        content: String(m.content ?? ""),
      })),
    ];
    const text = await callGateway(messages);
    return { text };
  });

export const generateTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { firstMessage?: string };
    return { firstMessage: String(i?.firstMessage ?? "") };
  })
  .handler(async ({ data }) => {
    if (!data.firstMessage.trim()) return { title: "New conversation" };
    const text = await callGateway([
      { role: "system", content: "Generate a concise 3-6 word title for this conversation. Return only the title, no quotes, no punctuation at the end." },
      { role: "user", content: data.firstMessage.slice(0, 500) },
    ]);
    return { title: text.trim().replace(/^["']|["']$/g, "").slice(0, 60) || "New conversation" };
  });

export const analyzeDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { filename?: string; mimeType?: string; dataUrl?: string; text?: string; mode?: string };
    return {
      filename: String(i?.filename ?? "document"),
      mimeType: String(i?.mimeType ?? ""),
      dataUrl: i?.dataUrl ? String(i.dataUrl) : "",
      text: i?.text ? String(i.text) : "",
      mode: String(i?.mode ?? "summary"),
    };
  })
  .handler(async ({ data }) => {
    const promptByMode: Record<string, string> = {
      summary: "Provide a clear executive summary of this document with key points and action items in markdown.",
      explain: "Explain this document in plain language as if to a beginner. Use markdown with sections.",
      detailed: "Provide a detailed structured analysis: overview, key concepts, important details, conclusions. Use markdown.",
      keypoints: "List the most important key concepts and points from this document as a bulleted markdown list.",
      actions: "Extract concrete action items from this document as a numbered markdown list.",
    };
    const instruction = promptByMode[data.mode] ?? promptByMode.summary;

    const userContent: Array<Record<string, unknown>> = [
      { type: "text", text: `${instruction}\n\nFilename: ${data.filename}` },
    ];
    if (data.dataUrl) {
      // Multimodal file input (PDF, etc.)
      userContent.push({
        type: "file",
        file: { filename: data.filename, file_data: data.dataUrl },
      });
    } else if (data.text) {
      userContent.push({ type: "text", text: `Document contents:\n\n${data.text.slice(0, 80_000)}` });
    } else {
      throw new Error("Either dataUrl or text must be provided");
    }

    const text = await callGateway([
      { role: "system", content: "You are a document analyst. Always return clean, well-formatted markdown. Never include raw binary, base64, or PDF object syntax." },
      { role: "user", content: userContent },
    ]);
    return { text };
  });

export const analyzeImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => {
    const i = input as { dataUrl?: string; prompt?: string };
    if (!i?.dataUrl) throw new Error("dataUrl required");
    return {
      dataUrl: String(i.dataUrl),
      prompt: String(i?.prompt ?? "Analyze this image."),
    };
  })
  .handler(async ({ data }) => {
    const text = await callGateway([
      {
        role: "system",
        content:
          "You are a vision analyst. Always respond in markdown with four sections: **Summary**, **Key Observations**, **Important Details**, **Suggested Actions**.",
      },
      {
        role: "user",
        content: [
          { type: "text", text: data.prompt },
          { type: "image_url", image_url: { url: data.dataUrl } },
        ],
      },
    ]);
    return { text };
  });
