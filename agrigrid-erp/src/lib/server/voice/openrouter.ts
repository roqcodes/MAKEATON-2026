/** OpenRouter Free Models Router — no fixed third-party model id in app config. */
const FREE_ROUTER_MODEL = "openrouter/free";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function openRouterChatCompletion(messages: ChatMessage[]): Promise<{
  text: string;
  modelUsed: string | null;
}> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured on the server.");
  }

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: FREE_ROUTER_MODEL,
      messages,
      response_format: { type: "json_object" },
    }),
  });

  const payload = (await res.json()) as {
    error?: { message?: string };
    model?: string;
    choices?: { message?: { content?: string } }[];
  };

  if (!res.ok) {
    const detail = payload.error?.message ?? res.statusText;
    throw new Error(`OpenRouter request failed: ${detail}`);
  }

  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenRouter returned an empty completion.");
  }

  return { text, modelUsed: payload.model ?? null };
}