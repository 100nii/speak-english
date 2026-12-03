# 100NI — Speak English

A responsive English-learning website with Hindi and Hinglish support. Tutor and translation features use an AI backend for open-ended sentences rather than fixed phrase matching.

## Learning experience

1. **Pronunciation** — browser text-to-speech and optional speech recognition. Browser support varies; this is not phonetic grading.
2. **AI tutor** — accepts Hindi, Roman Hindi/Hinglish and English; corrects full sentences, explains improvements in Hindi, offers alternatives, responds naturally and asks contextual follow-up questions.
3. **AI translation** — translates complete Hindi, Hinglish or English sentences by meaning rather than requiring saved phrase matches.

## Required AI backend setup

GitHub Pages is static hosting and cannot safely store a private API key. The repository includes a Cloudflare Worker at `worker/src/index.js` and deployment settings at `worker/wrangler.toml`.

1. Create a Cloudflare account and install Wrangler.
2. From the `worker` directory, run `npx wrangler secret put OPENAI_API_KEY` and paste your key into the secret prompt. Never commit the key or put it in `config.js`.
3. Run `npx wrangler deploy`.
4. Copy the deployed Worker URL and set `window.NI_CONFIG.apiUrl` in `config.js` to that URL followed by `/api/learning`.
5. Commit the public endpoint URL to the website branch and wait for GitHub Pages to redeploy.

The Worker validates the request, checks the allowed website origin, keeps the API key server-side and sends `store: false` to the OpenAI Responses API. API usage may incur charges; set usage limits in the provider account before public launch. The model can be changed with the `OPENAI_MODEL` Worker variable.

## Local development

Serve the repository over localhost or HTTPS. To test locally, set the Worker `ALLOWED_ORIGIN` variable to the exact local origin and set `config.js` to the Worker endpoint.

## Project files

- `index.html` — page structure
- `styles.css` — responsive white, purple and soft-grey design
- `app.js` — browser interactions and AI tutor/translation client
- `language-engine.js` — legacy local examples
- `config.js` — public Worker endpoint only; never store secrets here
- `worker/src/index.js` — secure AI backend
- `worker/wrangler.toml` — Worker deployment configuration
- `scripts/check.js` — regression checks
