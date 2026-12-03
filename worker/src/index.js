const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});

const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
});

const instructions = `You are 100NI, a patient English teacher for a Hindi-speaking learner.
Understand Hindi in Devanagari, Roman Hindi/Hinglish (including informal spelling), and English.
Never require an exact phrase match. Infer the intended meaning carefully. If genuinely ambiguous, ask one short clarifying question instead of inventing meaning.
Use simple, natural everyday English, with Canadian/North American usage where appropriate.
Keep explanations short, friendly and useful. Do not shame the learner.
Return ONLY valid JSON matching the requested fields. Hindi explanations should be in natural Devanagari.
For tutor tasks, correct the learner's whole sentence while preserving their intended meaning. Explain the most important one or two improvements. If the original is already natural, say so and do not invent an error. Give one alternative, then continue the conversation with one relevant question. Keep the conversation context and selected scenario.
For translation tasks, translate the complete input naturally, not word-by-word. Include a brief nuance note only when helpful.`;

function outputText(data) {
  for (const item of data.output || []) {
    if (item.type === "message") {
      for (const part of item.content || []) {
        if (part.type === "output_text" && part.text) return part.text;
      }
    }
  }
  return "";
}

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const requestOrigin = request.headers.get("Origin") || "";
    if (!allowedOrigin || requestOrigin !== allowedOrigin) {
      return new Response("Origin not allowed", { status: 403 });
    }
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
    }
    if (request.method !== "POST" || new URL(request.url).pathname !== "/api/learning") {
      return json({ error: "Not found" }, 404, allowedOrigin);
    }
    if (!env.OPENAI_API_KEY) return json({ error: "AI service is not configured yet." }, 503, allowedOrigin);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Please send a valid request." }, 400, allowedOrigin); }

    const action = body.action;
    const input = typeof body.input === "string" ? body.input.trim() : "";
    if (!["translate", "tutor"].includes(action)) return json({ error: "Unknown learning action." }, 400, allowedOrigin);
    if (!input || input.length > 1200) return json({ error: "Enter text between 1 and 1,200 characters." }, 400, allowedOrigin);

    const history = Array.isArray(body.history) ? body.history.slice(-12).filter(
      (item) => item && ["user", "assistant"].includes(item.role) && typeof item.content === "string"
    ).map((item) => ({ role: item.role, content: item.content.slice(0, 1200) })) : [];
    const scenario = ["work", "shop", "daily"].includes(body.scenario) ? body.scenario : "daily";

    const task = action === "translate"
      ? `Translate this complete Hindi/Hinglish/English text into natural English. Return JSON with exactly: translation (string), note (string; short Hindi note or empty string), alternative (string; natural alternative or empty string). Text: ${input}`
      : `Tutor task. Scenario: ${scenario}. Recent conversation (oldest first): ${JSON.stringify(history)}. Learner's latest message: ${input}. Return JSON with exactly: natural (correct natural English sentence), hindi (Hindi meaning in Devanagari), explanation (short Hindi explanation of the key correction; if already natural, say so), alternative (one alternative English expression), reply (a natural conversational reply that responds to what they said), replyHindi (Hindi meaning of your reply), followup (one relevant next question in English), followupHindi (its Hindi meaning).`;

    try {
      const upstream = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL || "gpt-6.2-astra",
          instructions,
          input: task,
          text: { format: { type: "json_object" } },
          max_output_tokens: action === "tutor" ? 700 : 350,
          store: false
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) {
        return json({ error: upstream.status === 429 ? "The AI service is busy or its usage limit has been reached. Please try again later." : "The AI service could not complete this request. Check the backend configuration." }, 502, allowedOrigin);
      }
      const raw = outputText(data);
      let result;
      try { result = JSON.parse(raw); }
      catch { return json({ error: "The AI returned an unreadable response. Please try again." }, 502, allowedOrigin); }
      return json({ result }, 200, allowedOrigin);
    } catch {
      return json({ error: "Could not reach the AI service. Check your connection and try again." }, 502, allowedOrigin);
    }
  }
};
