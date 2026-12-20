# 100NI Speak English — Muse Handover (20 Dec 2026)

## 1. Project identity and live deployment

- Product: **100NI – Speak English**
- Live site: https://100nii.github.io/speak-english/
- GitHub repository: https://github.com/100nii/speak-english
- Default/live branch: `main`
- Current upgrade branch: `upgrade/100ni-2.0`
- Pull request: https://github.com/100nii/speak-english/pull/22
- PR title: **100NI 2.0 — major learning experience upgrade**
- PR #22 is OPEN and DRAFT. It is NOT merged. The live `main` branch has NOT been changed by this upgrade.
- Current upgrade head at last check: `c87558b205d391a22d61f9794e261977d4f689ea`.
- Keep all further work on `upgrade/100ni-2.0` unless the owner explicitly asks otherwise.

## 2. Product purpose and non-negotiable requirements

Build a simple, high-quality, mobile-first English-speaking learning website for Hindi and Hinglish speakers.

- Free to use; no mandatory registration or account.
- No paid APIs or paid third-party services as a dependency.
- English sentences and practical speaking first; grammar is supporting material, not the centre.
- Explain naturally in Hindi and Hinglish/Roman Hindi; do not force Devanagari when it is not useful.
- Keep the experience fast, uncluttered, easy to navigate and usable on real phones.
- Mobile widths to verify: 360px, 390px and 443px.
- Existing user progress and saved vocabulary must not be lost.
- Local progress/backup approach should continue to work.
- Do not delete, rename, reset, rotate, or change the existing Cloudflare Worker named `100ni-ai`, its endpoint, secrets, environment variables, or API settings.
- Website comes first. Do not start a native app project unless the owner separately asks.

## 3. Product layout and navigation intent

The site uses a four-tab bottom navigation:
1. Home
2. Learn
3. Practice
4. Tools

Keep the Home screen focused and compact:
- Today's Practice
- Daily Goal
- Continue learning
- Level

Keep specialised tools in their appropriate tabs rather than mixing everything onto Home:
- AI Tutor
- Translator
- Grammar
- Stories
- Vocabulary
- Mistake review
- Backup/restore

Use compact cards and sensible two-column layouts where appropriate. Avoid huge hero sections, clutter, overflow, dead buttons, duplicate navigation, and content that is difficult to reach on a phone.

## 4. Existing project capabilities to preserve

Preserve existing lessons/course progression, tutor, translation, stories, listening/speaking practice, saved vocabulary, mistake tracking, local progress, and backup/restore. Do not replace the app wholesale or silently remove existing flows. Before changing data structures, inspect current code and add backwards-compatible migration logic.

## 5. Work already implemented on upgrade branch

### Visual refresh
- Added `upgrade-2.css` as an additive visual layer loaded after the existing `styles.css`.
- Updated typography, spacing, card surfaces, navigation, focus visibility, hover states and responsive polish.
- Added reduced-motion handling and responsive refinements.
- Existing original CSS and classes were retained; review the cascade before making further changes.

### Smart Vocabulary Review
- Added local spaced-repetition scheduling to the existing vocabulary records.
- Newly saved and legacy saved words can enter the review queue.
- A difficult word marked **Practise again** can return during the same session and is scheduled again for the next day.
- Remembered words advance through review intervals of 1, 3, 7, 14, 30, 60 and 90 days.
- UI shows how many saved words are due and the next review date for individual words.
- Schedule data lives with existing vocabulary records so existing local backup/restore carries it. No login, cloud account, or new service was added.

### Offline shell
- Service worker cache version was advanced to `100ni-shell-v15`.
- Added `upgrade-2.css` to the offline shell precache list.
- `scripts/check.js` was updated for the new cache version.

### Quiz answer feedback styling
- CSS overrides were added to `upgrade-2.css` and `styles.css`.
- `app.js` contains helper `applyDailyQuizAnswerStyle(button, correct)`, called from both initial render and answer-click paths.
- Helper sets background, border, text colour and opacity with inline `!important`.

### Offline audio
- The repository has an offline audio pack build workflow.
- `audio/manifest.json` contains 364 entries and `audio-library.js` is used by the app.
- Offline audio pack build/verification workflow passed on earlier commit `05ad269ca54131344ec7add5a0d0187fa9ea8188`.
- This verifies generation/manifest workflow only; it does NOT prove playback on the owner's physical Android phone. Test actual audio on Android Chrome and iOS/Safari if possible.
- Do not claim all audio works until tested on device. Owner previously reported Listen buttons failing and voices stuck on “Loading voices”; do not rely solely on browser `speechSynthesis` as the solution.

## 6. Current CI status — blocking issue

Latest checked GitHub Actions run:
- Workflow run ID: `50605351208`
- Job ID: `156149330739`
- Job: `static-checks`
- Project checks: PASS
- Worker request-handling tests: PASS
- Playwright/Chromium installation: PASS
- Mobile browser regression checks: FAIL

Failure occurs in `scripts/browser-check.cjs` around line 115, checking the correct Daily Challenge answer background colour.

Expected:
- background: `rgb(233, 248, 239)`
- text: `rgb(20, 91, 61)`

Observed:
- computed background: `rgb(255, 255, 255)`
- computed text: `rgb(20, 91, 61)`
- diagnostic HTML shows button class `answer-correct`, disabled, with inline style:
  `background-color: rgb(233, 248, 239) !important; border-color: rgb(121, 196, 159) !important; color: rgb(20, 91, 61) !important; opacity: 1 !important;`
- loaded stylesheets in test: `styles.css?v=20261204-2` and `upgrade-2.css?v=20261220-1`.

This is a real unresolved mismatch: inline style reports green but computed background is white. Investigate the browser cascade/render timing, animations/transitions, element state, pseudo-elements/overlay, test selector and any code resetting styles. Use Playwright to inspect computed style immediately and after a short animation frame sequence, matched CSS rules, pseudo-elements, bounding box, and screenshot. Check whether the wrong button is selected or a covering pseudo-element makes the visual appearance white. Reproduce at all three widths.

**Do not delete, skip, weaken, or rewrite the test merely to get a green workflow.** Fix the underlying issue, retain a meaningful assertion that checks the actual visible feedback, then rerun all CI workflows.

## 7. Current PR / publishing state

PR #22 is a draft and is not live. Keep it draft until:
- all project/static checks pass,
- Worker request-handling tests pass,
- mobile browser checks pass at 360/390/443,
- offline audio build workflow passes,
- a quick manual smoke test confirms navigation, lesson progression, vocabulary review, backup/restore, and quiz feedback.

Once all checks pass, report the final changed files and risks to the owner. Do not change Cloudflare Worker settings. Merge only when the owner explicitly approves publication or has clearly delegated publishing authority. After merge, verify the live GitHub Pages deployment and open the live URL to confirm the new asset/cache version is served.

## 8. Suggested next steps for Muse

1. Read the full current code in `app.js`, `index.html`, `styles.css`, `upgrade-2.css`, `sw.js`, `scripts/check.js`, and `scripts/browser-check.cjs` on branch `upgrade/100ni-2.0`.
2. Reproduce and fix the Daily Challenge correct-answer background mismatch. Do not paper over the assertion.
3. Run the complete project check and Playwright browser suite at 360, 390 and 443 widths.
4. Run the offline audio workflow. Do not infer physical-device playback from a successful build.
5. Test on actual mobile browser if possible: all four tabs, back/forward navigation, lessons, level selection, practice, vocabulary review scheduling, backup/restore, audio playback, offline reload, and layout overflow.
6. Check for console errors, broken links/buttons, stale service-worker cache, keyboard focus and reduced-motion behaviour.
7. Update PR #22 description and status to reflect actual verification. Keep draft until truly ready.
8. Ask the owner before merging/publishing if approval is not explicit.
9. Preserve all existing local data and the `100ni-ai` Cloudflare Worker configuration.

## 9. Owner's product preferences / acceptance criteria

- Clean, premium, light-blue visual style.
- Mobile-first, especially Samsung/Android Chrome.
- No registration wall.
- No paid API dependency.
- No clutter or oversized cards.
- Buttons must work and navigate to the expected section.
- Hindi + Hinglish explanations should feel natural.
- Practical daily English sentences and speaking confidence are more important than long grammar lectures.
- Keep the existing project identity and the single “100NI” brand mark; do not add repeated decorative branding.
- Explain important fixes and what was actually tested; do not silently claim completion.
