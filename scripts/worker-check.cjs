const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const source = fs.readFileSync("worker/src/index.js", "utf8").replace("export default {", "module.exports = {");
const testModule = { exports: {} };
const providerCalls = [];
let failGroq = false;
const cacheStore = new Map();
const sandbox = {
  module: testModule,
  exports: testModule.exports,
  Response,
  Request,
  URL,
  TextEncoder,
  crypto: globalThis.crypto,
  caches: { default: {
    match: async (key) => {
      const stored = cacheStore.get(key.url);
      return stored ? new Response(stored, { headers: { "Content-Type": "application/json" } }) : undefined;
    },
    put: async (key, response) => { cacheStore.set(key.url, await response.text()); }
  } },
  fetch: async (url, options) => {
    providerCalls.push({ url, options });
    if (url.includes("api.groq.com") && failGroq) return new Response("quota", { status: 429 });
    const requestBody = JSON.parse(options.body);
    const task = requestBody.messages?.[1]?.content || requestBody.contents?.[0]?.parts?.[0]?.text || "";
    const result = task.startsWith("Translate")
      ? { translation: "I am on my way.", note: "मैं रास्ते में हूँ।", alternative: "I'm coming." }
      : { natural: "I am learning.", hindi: "मैं सीख रहा हूँ।", explanation: "Use am with I.", alternative: "I'm studying.", reply: "Good work!", replyHindi: "बहुत अच्छा!", followup: "What are you learning?", followupHindi: "आप क्या सीख रहे हैं?" };
    if (url.includes("generativelanguage.googleapis.com")) {
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(result) } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
};
vm.runInNewContext(source, sandbox);
const worker = testModule.exports;
const env = { ALLOWED_ORIGIN: "https://100nii.github.io" };
const makeRequest = (path, method = "GET", body, ip) => new Request("https://worker.example" + path, {
  method,
  headers: { Origin: env.ALLOWED_ORIGIN, ...(ip ? { "CF-Connecting-IP": ip } : {}), ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
  ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) })
});
(async () => {
  let response = await worker.fetch(new Request("https://worker.example/api/status", { headers: { Origin: "https://attacker.example" } }), env);
  assert.equal(response.status, 403, "Reject unapproved origins");

  response = await worker.fetch(makeRequest("/api/status"), env);
  assert.equal(response.status, 200, "Allow status checks from the site origin");
  assert.equal((await response.json()).configuredProviders.length, 0, "Do not report providers that are not configured");

  response = await worker.fetch(makeRequest("/api/learning", "OPTIONS"), env);
  assert.equal(response.status, 204, "Allow browser CORS preflight requests");
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), env.ALLOWED_ORIGIN, "Return the approved origin in preflight responses");

  response = await worker.fetch(makeRequest("/api/learning", "POST", "{"), env);
  assert.equal(response.status, 400, "Reject invalid JSON");

  response = await worker.fetch(makeRequest("/api/learning", "POST", "x".repeat(10001)), env);
  assert.equal(response.status, 413, "Reject oversized requests");

  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "unknown", input: "hello" }), env);
  assert.equal(response.status, 400, "Reject unsupported actions");

  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "tutor", input: "x".repeat(1201) }), env);
  assert.equal(response.status, 400, "Reject input longer than the documented 1,200-character limit");

  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "tutor", input: "hello" }), env);
  assert.equal(response.status, 503, "Explain when no free AI provider is configured");

  const providerEnv = { ...env, GROQ_API_KEY: "test-only", GROQ_MODEL: "test-model" };
  response = await worker.fetch(makeRequest("/api/learning", "POST", {
    action: "tutor", input: "Please explain this lesson",
    lessonContext: JSON.stringify({ title: "Present continuous", examples: [["मैं काम कर रहा हूँ", "I am working"]] })
  }), providerEnv);
  assert.equal(response.status, 200, "Tutor should return a successful provider response");
  assert.equal((await response.json()).provider, "Groq", "Report the provider used");
  const tutorTask = JSON.parse(providerCalls.at(-1).options.body).messages[1].content;
  assert.ok(tutorTask.includes("Present continuous") && tutorTask.includes("I am working"), "Pass actual lesson examples to the tutor");

  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "translate", input: "M ghar ja raha hu", style: "polite" }), providerEnv);
  assert.equal(response.status, 200, "Translation should return a successful provider response");
  const translationTask = JSON.parse(providerCalls.at(-1).options.body).messages[1].content;
  assert.ok(translationTask.includes("respectful, professional English"), "Apply the selected translation style");

  failGroq = true;
  const fallbackEnv = { ...providerEnv, GEMINI_API_KEY: "test-only" };
  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "tutor", input: "Hello" }), fallbackEnv);
  assert.equal(response.status, 200, "Try Gemini after the primary provider fails");
  const fallbackResult = await response.json();
  assert.equal(fallbackResult.provider, "Gemini", "Report the fallback provider");
  assert.equal(fallbackResult.fallbackUsed, true, "Mark when a fallback provider answered");

  // --- Abuse/cost hardening (2026-12-20) ---
  response = await worker.fetch(new Request("https://worker.example/api/learning", {
    method: "POST",
    headers: { Origin: env.ALLOWED_ORIGIN, "Content-Type": "text/plain", "CF-Connecting-IP": "9.9.9.1" },
    body: JSON.stringify({ action: "tutor", input: "hello" })
  }), providerEnv);
  assert.equal(response.status, 415, "Reject non-JSON content types before any provider is called");

  failGroq = false;
  const callsBeforeCacheTest = providerCalls.length;
  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "translate", input: "Main ghar ja raha hun" }, "9.9.9.2"), providerEnv);
  assert.equal(response.status, 200, "First identical translation reaches a provider");
  assert.equal(JSON.parse(providerCalls.at(-1).options.body).max_tokens, 250, "Translate output tokens are capped at 250");
  response = await worker.fetch(makeRequest("/api/learning", "POST", { action: "translate", input: "  main   ghar ja raha hun " }, "9.9.9.3"), providerEnv);
  assert.equal(response.status, 200, "Repeated identical translation is served successfully");
  assert.equal((await response.json()).cached, true, "Repeated identical translation comes from cache");
  assert.equal(providerCalls.length, callsBeforeCacheTest + 1, "Cached translation spends no extra provider quota");

  let limited = null;
  for (let i = 0; i < 13; i++) {
    limited = await worker.fetch(makeRequest("/api/learning", "POST", { action: "tutor", input: "practice " + i }, "9.9.9.4"), providerEnv);
    if (i < 12) assert.equal(limited.status, 200, "Honest learner requests within the burst limit succeed");
  }
  assert.equal(limited.status, 429, "Per-IP burst limit stops scripted abuse");
  assert.ok(Number(limited.headers.get("Retry-After")) >= 1, "Rate limit tells the client when to retry");
  assert.equal(JSON.parse(providerCalls.at(-1).options.body).max_tokens, 450, "Tutor output tokens are capped at 450");

  console.log("Worker checks passed: CORS, status, malformed/oversized requests, validation, provider limits, lesson context, translation style, Gemini fallback, content-type rejection, translate cache, token caps and per-IP rate limit.");
})().catch(error => { console.error(error); process.exitCode = 1; });
