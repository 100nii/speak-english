# 100NI — Speak English

A responsive Hindi-supported English practice website built with plain HTML, CSS and JavaScript. It has no build step and no required paid services.

## Current experience

The page follows the approved order:

1. **Pronunciation** — browser text-to-speech playback and optional speech recognition where supported.
2. **Tutor** — guided sample conversations for work, shopping and everyday situations.
3. **Translation** — a Hindi and Roman-Hindi (Hinglish) phrase guide for common everyday sentences.

The visual theme uses white, purple and soft grey. The 100NI wordmark appears once in the page header, in a light-blue shimmer treatment. The layout adapts to mobile and desktop.

## Run locally

Open `index.html` in a modern browser. For microphone permissions and clipboard features, it is better to serve the folder from a local development server or deploy it to HTTPS hosting.

There is no npm install, compilation or environment file.

## Browser notes

- Pronunciation playback uses the browser's Web Speech synthesis feature, with selectable slow, comfortable and normal playback speeds and six quick practice phrases.
- Speech recognition uses the browser's Web Speech recognition feature when available. Support varies by browser and device; the interface provides a fallback.
- The website does not claim to grade pronunciation or calculate an accuracy score.
- The tutor and translation sections are guided local demos, not connected AI services. `language-engine.js` contains reusable sentence-coaching rules and a phrase matcher for common English and Hinglish inputs. The tutor shows a natural sentence, a short explanation, a Hindi meaning and an alternative expression when a supported pattern matches. Its guided work, store and daily scenarios add a relevant next question to keep practice moving without pretending to be a live AI conversation. The translation section accepts both Devanagari Hindi and common Roman-Hindi spellings (for example, `M ghar ja rha hu`) and can read or copy the matched English phrase. It is not an unrestricted translator: unsupported or ambiguous sentences are not guessed, and a real AI tutor/translator would require an approved backend service.

## Free deployment option

GitHub Pages can host this static website for free:

1. Open the repository settings on GitHub.
2. Open **Pages** under **Code and automation**.
3. Select **Deploy from a branch**.
4. Choose the branch containing the website and the root folder, then save.
5. Wait for GitHub Pages to publish the site.

A custom domain is optional and may cost money.

## Future integrations (optional)

A real AI tutor or unrestricted translation service would need a trusted backend and a provider API. Do not put private API keys in browser JavaScript or commit them to this repository. These integrations should only be added after the owner chooses a provider and approves any costs.

## Project files

- `index.html` — page structure and content
- `styles.css` — responsive visual design
- `app.js` — browser interactions and conversation UI
- `language-engine.js` — shared sentence coaching, Hinglish normalization and phrase matching
