const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin) }
});
const instructions = "You are 100NI, a patient English teacher for a Hindi-speaking learner. Understand Hindi in Devanagari, Roman Hindi/Hinglish and English. Never require exact phrase matches. Infer intended meaning carefully; ask one short clarification if genuinely ambiguous. Use simple everyday North American English. Keep explanations short and friendly. Return ONLY valid JSON. Hindi explanations must be natural Devanagari. For tutor tasks, correct the whole sentence while preserving meaning, explain one or two key improvements, give one alternative, respond naturally and ask one relevant follow-up. If the sentence is already natural, say so. For translation, translate the complete meaning naturally, not word-for-word.";
function extractJson(value) {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/i, "");
  try { return JSON.parse(cleaned); } catch {}
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) { try { return JSON.parse(cleaned.slice(start, end + 1)); } catch {} }
  return null;
}
async function callGroq(env, task) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "system", content: instructions }, { role: "user", content: task }],
      response_format: { type: "json_object" }, max_tokens: 700, temperature: 0.4 })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Groq returned " + response.status);
  const result = extractJson(data.choices?.[0]?.message?.content);
  if (!result) throw new Error("Groq returned invalid JSON");
  return result;
}
async function callGemini(env, task) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: "user", parts: [{ text: task }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 700, temperature: 0.4 } }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Gemini returned " + response.status);
  const result = extractJson((data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join(""));
  if (!result) throw new Error("Gemini returned invalid JSON");
  return result;
}
async function callCloudflare(env, task) {
  if (!env.AI) throw new Error("Cloudflare AI binding unavailable");
  const data = await env.AI.run(env.CLOUDFLARE_MODEL || "@cf/openai/gpt-oss-20b", {
    messages: [{ role: "system", content: instructions }, { role: "user", content: task }],
    max_tokens: 700, temperature: 0.4
  });
  const result = extractJson(data.response || data.output_text || data.result || "");
  if (!result) throw new Error("Cloudflare AI returned invalid JSON");
  return result;
}
export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    const requestOrigin = request.headers.get("Origin") || "";
    if (!allowedOrigin || requestOrigin !== allowedOrigin) return new Response("Origin not allowed", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(allowedOrigin) });
    const path = new URL(request.url).pathname;
    if (request.method === "GET" && path === "/api/status") {
      return json({ service: "100NI learning API",
        configuredProviders: [env.GROQ_API_KEY ? "Groq" : null, env.GEMINI_API_KEY ? "Gemini" : null, env.AI ? "Cloudflare Workers AI" : null].filter(Boolean),
        note: "Provider availability depends on each provider's free-tier quota." }, 200, allowedOrigin);
    }
    if (request.method !== "POST" || path !== "/api/learning") return json({ error: "Not found" }, 404, allowedOrigin);
    let body;
    let rawBody;
    try { rawBody = await request.text(); } catch { return json({ error: "Please send a valid request." }, 400, allowedOrigin); }
    if (rawBody.length > 10000) return json({ error: "This request is too large. Please shorten your message and try again." }, 413, allowedOrigin);
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Please send a valid request." }, 400, allowedOrigin); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Please send a valid request." }, 400, allowedOrigin);
    const action = body.action, input = typeof body.input === "string" ? body.input.trim() : "";
    if (!["translate", "tutor"].includes(action)) return json({ error: "Unknown learning action." }, 400, allowedOrigin);
    if (!input || input.length > 1200) return json({ error: "Enter text between 1 and 1,200 characters." }, 400, allowedOrigin);
    const history = Array.isArray(body.history) ? body.history.slice(-8).filter((item) =>
      item && ["user", "assistant"].includes(item.role) && typeof item.content === "string"
    ).map((item) => ({ role: item.role, content: item.content.slice(0, 700) })) : [];
    const scenario = ["work", "shop", "daily", "interview", "phone", "appointment", "travel", "meeting"].includes(body.scenario) ? body.scenario : "daily";
    const lessonContext = typeof body.lessonContext === "string" ? body.lessonContext.slice(0, 3000) : "";
    const translationStyle = ["natural", "casual", "polite", "simple"].includes(body.style) ? body.style : "natural";
    const styleGuidance = { natural: "Use natural everyday English.", casual: "Use relaxed, friendly conversational English.", polite: "Use respectful, professional English suitable for work or office situations.", simple: "Use short, simple English with familiar words while preserving the full meaning." };
    const task = action === "translate"
      ? "Translate this complete Hindi/Hinglish/English text into English. Style: " + styleGuidance[translationStyle] + " Return JSON with exactly: translation (string), note (short Hindi note or empty string), alternative (natural alternative or empty string). Text: " + input
      : "Tutor task. Scenario: " + scenario + ". Current lesson context (use this to answer the learner accurately; if empty, ignore it): " + lessonContext + ". Recent conversation (oldest first): " + JSON.stringify(history) + ". Learner's latest message: " + input + ". Return JSON with exactly: natural, hindi, explanation, alternative, reply, replyHindi, followup, followupHindi. All values are strings. Hindi values must be Devanagari.";
    const providers = [
      env.GROQ_API_KEY ? ["Groq", () => callGroq(env, task)] : null,
      env.GEMINI_API_KEY ? ["Gemini", () => callGemini(env, task)] : null,
      env.AI ? ["Cloudflare Workers AI", () => callCloudflare(env, task)] : null
    ].filter(Boolean);
    if (!providers.length) return json({ error: "No AI provider is connected yet. Add a free-tier provider key in Cloudflare Worker secrets." }, 503, allowedOrigin);
    const failures = [];
    for (const provider of providers) {
      try {
        const result = await provider[1]();
        return json({ result, provider: provider[0], fallbackUsed: failures.length > 0 }, 200, allowedOrigin);
      } catch (error) { failures.push(provider[0]); }
    }
    return json({ error: "All connected free AI providers are temporarily unavailable or have reached their limits. Please try again shortly.", providersTried: failures }, 503, allowedOrigin);
  }
};
