const corsHeaders = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const json = (body, status, origin, extraHeaders = {}) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(origin), ...extraHeaders }
});

// ---- Abuse / cost hardening (2026-12-20) ----
// API keys live ONLY in Worker secrets; nothing secret is in this file or the
// public website. These caps exist so a stranger cannot burn the owner's
// free quota (or create a bill if billing is ever switched on).
// Output caps: tutor JSON has 8 short fields, translate JSON has 3.
const MAX_OUTPUT_TOKENS = { tutor: 450, translate: 250 };
// Best-effort per-IP burst limit. This Map lives inside one Worker isolate:
// it resets when the isolate restarts and each Cloudflare location has its
// own copy, so it is a speed bump against scripted abuse, NOT a hard quota.
// The hard protection is the provider-side quota/billing cap the owner sets
// in each provider account. No extra bindings/account setup are required,
// so this cannot break deployment.
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_PER_IP = 12;      // honest chat replies take 8-20s; 12/min is generous
const RATE_LIMIT_GLOBAL = 240;     // per-isolate ceiling across all IPs
const rateBuckets = new Map();     // ip -> array of request timestamps
let globalHits = [];
function rateLimitRetryAfter(ip, now) {
  globalHits = globalHits.filter((t) => now - t < RATE_WINDOW_MS);
  if (globalHits.length >= RATE_LIMIT_GLOBAL) {
    return Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - globalHits[0])) / 1000));
  }
  const hits = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_LIMIT_PER_IP) {
    rateBuckets.set(ip, hits);
    return Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - hits[0])) / 1000));
  }
  hits.push(now);
  globalHits.push(now);
  rateBuckets.set(ip, hits);
  if (rateBuckets.size > 5000) { // keep memory bounded; drop oldest buckets
    for (const key of rateBuckets.keys()) { rateBuckets.delete(key); if (rateBuckets.size <= 4000) break; }
  }
  return 0;
}
async function translateCacheKey(style, input) {
  // Hash only: the learner's raw text never appears in a cache URL.
  const data = new TextEncoder().encode(style + "\n" + input.trim().toLowerCase().replace(/\s+/g, " "));
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return new Request("https://100ni-cache.local/translate/" + hex);
}
const instructions = "You are 100NI, a patient English teacher for a Hindi-speaking learner. Understand Hindi in Devanagari, Roman Hindi/Hinglish and English. Never require exact phrase matches. Infer intended meaning carefully; ask one short clarification if genuinely ambiguous. Use simple everyday North American English. Keep explanations short and friendly. Return ONLY valid JSON. English-first: explanation, reply and followup must be simple English. Hindi appears ONLY in the hindi/replyHindi meaning fields (natural Devanagari, one short line each); followupHindi must be an empty string. For tutor tasks, give ONE structured concise reply: correct the whole sentence while preserving meaning, explain ONE key improvement in simple English, and ask ONE relevant follow-up question. Do not add extra alternatives or a separate conversational reply. If the sentence is already natural, say so. For translation, translate the complete meaning naturally, not word-for-word.";
function extractJson(value) {
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}$/i, "");
  try { return JSON.parse(cleaned); } catch {}
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start >= 0 && end > start) { try { return JSON.parse(cleaned.slice(start, end + 1)); } catch {} }
  return null;
}
async function callGroq(env, task, maxTokens) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ model: env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "system", content: instructions }, { role: "user", content: task }],
      response_format: { type: "json_object" }, max_tokens: maxTokens, temperature: 0.4 })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Groq returned " + response.status);
  const result = extractJson(data.choices?.[0]?.message?.content);
  if (!result) throw new Error("Groq returned invalid JSON");
  return result;
}
async function callGemini(env, task, maxTokens) {
  const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: instructions }] },
      contents: [{ role: "user", parts: [{ text: task }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: maxTokens, temperature: 0.4 } }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Gemini returned " + response.status);
  const result = extractJson((data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join(""));
  if (!result) throw new Error("Gemini returned invalid JSON");
  return result;
}
async function callCloudflare(env, task, maxTokens) {
  if (!env.AI) throw new Error("Cloudflare AI binding unavailable");
  const data = await env.AI.run(env.CLOUDFLARE_MODEL || "@cf/openai/gpt-oss-20b", {
    messages: [{ role: "system", content: instructions }, { role: "user", content: task }],
    max_tokens: maxTokens, temperature: 0.4
  });
  const result = extractJson(data.response || data.output_text || data.result || "");
  if (!result) throw new Error("Cloudflare AI returned invalid JSON");
  return result;
}
export default {
  async fetch(request, env, ctx) {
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
    if (!(request.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
      return json({ error: "Please send a valid request." }, 415, allowedOrigin);
    }
    let body;
    let rawBody;
    try { rawBody = await request.text(); } catch { return json({ error: "Please send a valid request." }, 400, allowedOrigin); }
    if (rawBody.length > 8000) return json({ error: "This request is too large. Please shorten your message and try again." }, 413, allowedOrigin);
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Please send a valid request." }, 400, allowedOrigin); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Please send a valid request." }, 400, allowedOrigin);
    const action = body.action, input = typeof body.input === "string" ? body.input.trim() : "";
    if (!["translate", "tutor"].includes(action)) return json({ error: "Unknown learning action." }, 400, allowedOrigin);
    if (!input || input.length > 1200) return json({ error: "Enter text between 1 and 1,200 characters." }, 400, allowedOrigin);
    const history = Array.isArray(body.history) ? body.history.slice(-8).filter((item) =>
      item && ["user", "assistant"].includes(item.role) && typeof item.content === "string"
    ).map((item) => ({ role: item.role, content: item.content.slice(0, 500) })) : [];
    const scenario = ["work", "shop", "daily", "interview", "phone", "appointment", "travel", "meeting"].includes(body.scenario) ? body.scenario : "daily";
    const lessonContext = typeof body.lessonContext === "string" ? body.lessonContext.slice(0, 2000) : "";
    const translationStyle = ["natural", "casual", "polite", "simple"].includes(body.style) ? body.style : "natural";
    const styleGuidance = { natural: "Use natural everyday English.", casual: "Use relaxed, friendly conversational English.", polite: "Use respectful, professional English suitable for work or office situations.", simple: "Use short, simple English with familiar words while preserving the full meaning." };
    const task = action === "translate"
      ? "Translate this complete Hindi/Hinglish/English text into English. Style: " + styleGuidance[translationStyle] + " Return JSON with exactly: translation (string), note (short Hindi note or empty string), alternative (natural alternative or empty string). Text: " + input
      : "Tutor task. Scenario: " + scenario + ". Current lesson context (use this to answer the learner accurately; if empty, ignore it): " + lessonContext + ". Recent conversation (oldest first): " + JSON.stringify(history) + ". Learner's latest message: " + input + ". Return JSON with exactly: natural, hindi, explanation, alternative, reply, replyHindi, followup, followupHindi. alternative, reply and replyHindi must be empty strings (one structured reply only, no extra blocks). All values are strings. explanation, reply and followup in simple English only. hindi and replyHindi are one short Devanagari meaning line each. followupHindi must be an empty string.";
    // Identical translations are served from Cloudflare's cache for free:
    // no provider quota is spent when many learners ask the same sentence.
    // Tutor replies are NOT cached (they depend on history/lesson context).
    let cache = null, cacheKey = null;
    if (action === "translate") {
      try {
        cache = typeof caches !== "undefined" ? caches.default : null;
        if (cache) {
          cacheKey = await translateCacheKey(translationStyle, input);
          const hit = await cache.match(cacheKey);
          if (hit) {
            const cached = await hit.json().catch(() => null);
            if (cached && cached.result) return json({ ...cached, cached: true }, 200, allowedOrigin);
          }
        }
      } catch { cache = null; cacheKey = null; }
    }
    const clientIp = request.headers.get("CF-Connecting-IP")
      || (request.headers.get("X-Forwarded-For") || "").split(",")[0].trim() || "unknown";
    const retryAfter = rateLimitRetryAfter(clientIp, Date.now());
    if (retryAfter > 0) {
      return json({ error: "Bahut zyada requests ho gayi hain. Thodi der ruk kar phir try karo — tab tak offline help milegi. / Too many requests. Please wait a little; offline help is available meanwhile." },
        429, allowedOrigin, { "Retry-After": String(retryAfter) });
    }
    const maxTokens = MAX_OUTPUT_TOKENS[action];
    const providers = [
      env.GROQ_API_KEY ? ["Groq", () => callGroq(env, task, maxTokens)] : null,
      env.GEMINI_API_KEY ? ["Gemini", () => callGemini(env, task, maxTokens)] : null,
      env.AI ? ["Cloudflare Workers AI", () => callCloudflare(env, task, maxTokens)] : null
    ].filter(Boolean);
    if (!providers.length) return json({ error: "No AI provider is connected yet. Add a free-tier provider key in Cloudflare Worker secrets." }, 503, allowedOrigin);
    const failures = [];
    for (const provider of providers) {
      try {
        const result = await provider[1]();
        const payload = { result, provider: provider[0], fallbackUsed: failures.length > 0 };
        if (cache && cacheKey) {
          const stored = new Response(JSON.stringify(payload), {
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=604800" }
          });
          try { (ctx && ctx.waitUntil ? ctx.waitUntil(cache.put(cacheKey, stored)) : cache.put(cacheKey, stored)); } catch {}
        }
        return json(payload, 200, allowedOrigin);
      } catch (error) { failures.push(provider[0]); }
    }
    return json({ error: "All connected free AI providers are temporarily unavailable or have reached their limits. Please try again shortly.", providersTried: failures }, 503, allowedOrigin);
  }
};
