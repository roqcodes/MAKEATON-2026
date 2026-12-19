const FAST_MODELS = [
  "google/gemini-2.0-flash-lite-001",
  "google/gemini-2.0-flash-001",
  "meta-llama/llama-3.3-70b-instruct:free",
  "openrouter/free",
];

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export async function openRouterChatCompletion(messages: ChatMessage[]): Promise<{
  text: string;
  modelUsed: string | null;
}> {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured for Edge Functions.");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        models: FAST_MODELS,
        model: FAST_MODELS[0],
        messages,
        response_format: { type: "json_object" },
      }),
    });

    clearTimeout(timer);

    const payload = (await res.json()) as {
      error?: { message?: string };
      model?: string;
      choices?: { message?: { content?: string } }[];
    };

    if (!res.ok) {
      throw new Error(`OpenRouter request failed: ${payload.error?.message ?? res.statusText}`);
    }

    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("OpenRouter returned an empty completion.");
    return { text, modelUsed: payload.model ?? null };
  } finally {
    clearTimeout(timer);
  }
}
