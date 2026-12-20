# 100NI — Speak English

A responsive English-learning website with Hindi and Hinglish support. Tutor and translation use open-ended AI rather than fixed phrase matching.

## Learning experience

The Home screen prioritises today's bilingual phrase, a three-action daily goal, the next lesson and a three-level selector. The value proposition clearly states that 100NI is free, supports Hindi/Hinglish, works offline for core lessons and needs no sign-up. Today's phrase can be copied or shared using the device share sheet when supported.

The course library includes ten bilingual lessons in each of three starting levels, plus a second ten-lesson Intermediate course (40 lessons total across four course tracks). Each lesson has five Hindi-English examples and a quick checkpoint, plus a six-question placement check. Learner activity, streaks, weekly activity, quiz scores, saved words and corrections remain on the device. The vocabulary book includes spaced-repetition review: saved words are scheduled at 1, 3, 7, 14, 30, 60 and 90-day intervals when remembered; words marked for more practice return in the same session and are due again the next day. Review schedules are stored inside the existing local vocabulary backup data. The date-fixed daily word can be saved directly to the learner's word list. The grammar lab offers eight guided sentence patterns. Listening exercises reveal the comprehension question only after the learner starts playback. Sixteen short stories provide line-by-line Hindi meaning and comprehension checks, including ten new intermediate stories about travel, workplace communication, appointments, shopping and community life. Listening practice includes eight everyday situations: work, store, appointments, travel, phone calls, cafés, neighbours and team meetings.

1. Pronunciation — pre-generated synthetic English MP3 audio is used for current lesson examples, all 16 stories and all eight listening exercises, with device text-to-speech as a fallback for new or custom sentences. If neither audio path works, the English transcript remains visible. Optional speech recognition compares recognised words only; it is not phonetic pronunciation grading. The tutor chat also supports optional English or Hindi voice transcription, with a review-before-send step.
2. AI tutor — accepts Hindi, Roman Hindi/Hinglish and English; corrects complete sentences, explains improvements in Hindi, offers alternatives, responds naturally and asks contextual follow-up questions.
3. AI translation — translates complete Hindi, Hinglish or English sentences by meaning.

- **Progress backup:** Learners can download a versioned private JSON backup and restore it on another browser/device. Restore validates the file and asks before replacing local learning data. Completed lessons, quiz scores, activity, vocabulary, corrections and saved lesson/story bookmarks are included. Reset is explicit and device-local. AI chat history is not included.
- **AI service status:** The tutor checks the public Worker status endpoint and explains whether a free-tier provider is configured. Provider quota and network availability can still vary.

- **Offline audio:** The build script generates the current lesson, story and listening clips with eSpeak and FFmpeg; no paid TTS API is required. The current generated pack contains 364 synthetic US-English MP3 clips (about 7.95 MB).

## Zero-cost AI setup

The backend supports free-tier providers and best-effort failover. It does not automatically switch to a paid plan.

Provider order:
1. Groq — primary, model openai/gpt-oss-120b.
2. Google Gemini API — fallback, model gemini-3.5-flash-lite.
3. Cloudflare Workers AI — fallback, model @cf/openai/gpt-oss-20b.

Free tiers have changing quotas and can temporarily reject requests. The backend tries the next configured provider after a provider error or quota response. If all providers are unavailable, the website shows a retry message. This does not guarantee unlimited capacity or 100 simultaneous users.

### Configure provider keys

GitHub Pages is static hosting and must never contain private API keys. Store keys as Cloudflare Worker secrets:

    cd worker
    npx wrangler secret put GROQ_API_KEY
    npx wrangler secret put GEMINI_API_KEY
    npx wrangler deploy

Wrangler prompts for each value. Never paste keys into chat, commit them to GitHub, or put them in config.js. You can configure only Groq initially and add Gemini later. Cloudflare Workers AI uses the [ai] binding and does not need a separate provider key, but its free allocation is limited.

Set config.js apiUrl to the deployed Worker URL plus /api/learning. ALLOWED_ORIGIN is set to https://100nii.github.io. GitHub Pages and the Cloudflare Worker deploy separately: after changing worker/src/index.js, deploy the Worker from the worker directory with `npx wrangler deploy`.

If updating through the Cloudflare dashboard instead of Wrangler, open the existing `100ni-ai` Worker, choose **Edit code**, replace its module code with `worker/src/index.js`, and deploy. Edit the existing Worker rather than creating a new one so its current secrets, variables and AI binding stay attached.

### Free-tier and privacy notes

- Groq Free has organization-wide request and token limits. Its currently published table lists 30 requests/minute, 1,000 requests/day and 200,000 tokens/day for openai/gpt-oss-120b. Your account's limits may differ.
- Gemini free-tier limits vary by model and project. Google's free-tier terms state submitted content may be used to improve its products. Do not send sensitive personal information through the free tier.
- Cloudflare Workers AI currently includes 10,000 Neurons/day on Workers Free. Usage beyond that requires a paid plan. This project does not enable paid billing automatically.
- Do not upgrade provider accounts or add paid billing if the project must remain at $0.
- CORS origin checking is not authentication and cannot prevent scripted abuse. Before a public launch, add abuse controls and monitor provider quotas. This implementation does not promise a fixed number of simultaneous users.
- Tutor and translation text is sent to whichever configured provider answers. The interface warns learners not to submit sensitive information. Review each provider’s privacy terms before public launch.
- Core lessons, saved progress, vocabulary, mistakes, placement results and activity history are stored locally in the learner’s browser. The installable web app caches its lesson shell for offline access; AI tutor and translation still need internet. Learners can install it from the Tools tab or their browser menu. No account is required.

Official quota references:
- Groq: https://console.groq.com/docs/rate-limits
- Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Cloudflare Workers AI: https://developers.cloudflare.com/workers-ai/platform/pricing/

## Local development

Serve the repository over localhost or HTTPS. For local testing, change ALLOWED_ORIGIN to the exact local origin and set config.js to the Worker endpoint.

## Project files

- index.html — page structure, placement check, daily dashboard and four-tab navigation
- styles.css — responsive blue-and-white learning-app design
- app.js — bilingual lessons for three levels, local progress and activity tracking, listening and speaking practice, and AI tutor/translation client
- language-engine.js — legacy local examples
- config.js — public Worker endpoint only; never store secrets here
- worker/src/index.js — multi-provider secure AI backend and fallback
- worker/wrangler.toml — Worker configuration and Cloudflare AI binding
- scripts/check.js — content, UI, accessibility and regression checks
- scripts/worker-check.cjs — automated Worker tests for CORS, validation, provider fallback and lesson context
- sw.js / manifest.webmanifest / offline.html / icon.svg — installable offline web-app shell
