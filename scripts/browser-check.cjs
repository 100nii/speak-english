const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8"
};

const server = http.createServer((request, response) => {
  const pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
  let filePath = path.resolve(root, "." + pathname);
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  try {
    if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, "index.html");
    const stat = fs.statSync(filePath);
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": "no-store"
    });
    if (request.method === "HEAD") response.end();
    else fs.createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

async function run() {
  await new Promise((resolve) => server.listen(4173, "127.0.0.1", resolve));
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const results = [];

  try {
    for (const width of [360, 390, 443]) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 1,
        isMobile: true,
        hasTouch: true
      });
      const page = await context.newPage();
      await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
      await page.waitForSelector('.bottom-nav [data-tab="home"]');

      const initial = await page.evaluate(() => ({
        viewport: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        scrollX: window.scrollX,
        scrollRestoration: history.scrollRestoration
      }));
      assert.equal(initial.scrollX, 0, "The page must start aligned to the left edge");
      assert.ok(initial.documentWidth <= width + 1, "The document must not overflow horizontally at " + width + "px");
      assert.ok(initial.bodyWidth <= width + 1, "The body must not overflow horizontally at " + width + "px");
      assert.equal(initial.scrollRestoration, "manual", "Reload must not restore an old mid-page scroll position");

      for (const tab of ["learn", "practice", "tools", "home"]) {
        const button = page.locator('.bottom-nav [data-tab="' + tab + '"]');
        await button.click();
        await page.waitForFunction((name) => {
          const page = document.querySelector('.app-page[data-page="' + name + '"]');
          const button = document.querySelector('.bottom-nav [data-tab="' + name + '"]');
          return page?.classList.contains("active") && button?.getAttribute("aria-pressed") === "true";
        }, tab);
        const hitTargetWorks = await button.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
          return hit === element || element.contains(hit);
        });
        assert.ok(hitTargetWorks, "Bottom navigation must not be covered at " + width + "px (" + tab + ")");
      }

      await page.locator('[data-tab="learn"]').click();
      await page.locator(".course-row").first().click();
      await page.waitForSelector("#lessonView:not([hidden])");
      const bilingualLayout = await page.evaluate(() => {
        const hindi = document.querySelector("#lessonContrast b").getBoundingClientRect();
        const english = document.querySelector("#lessonContrast strong").getBoundingClientRect();
        return { hindiBottom: hindi.bottom, englishTop: english.top };
      });
      assert.ok(
        bilingualLayout.hindiBottom <= bilingualLayout.englishTop + 1,
        "Hindi and English lesson examples must appear on separate lines at " + width + "px"
      );

      await page.locator("#backToLessons").click();
      await page.locator('[data-tab="practice"]').click();
      await page.locator("#dailyQuizOptions button").first().click();
      const savedAttempt = await page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem("100ni-daily-quiz-progress") || "null");
        const correct = document.querySelector("#dailyQuizOptions .answer-correct");
        return {
          answer: saved?.answers?.[0],
          correctBackground: correct ? getComputedStyle(correct).backgroundColor : null,
          correctText: correct ? getComputedStyle(correct).color : null
        };
      });
      assert.equal(savedAttempt.answer, 0, "The first Daily Challenge answer must save immediately");
      assert.equal(savedAttempt.correctBackground, "rgb(233, 248, 239)", "Correct quiz answers must have a readable green background");
      assert.equal(savedAttempt.correctText, "rgb(20, 91, 61)", "Correct quiz answers must have readable dark-green text");

      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator('[data-tab="practice"]').click();
      const restored = await page.evaluate(() => ({
        disabled: document.querySelector("#dailyQuizOptions button")?.disabled,
        correctCount: document.querySelectorAll("#dailyQuizOptions .answer-correct").length,
        wrongCount: document.querySelectorAll("#dailyQuizOptions .answer-wrong").length
      }));
      assert.equal(restored.disabled, true, "The answered question must remain locked after refresh");
      assert.equal(restored.correctCount, 1, "The correct answer must remain highlighted after refresh");
      assert.ok(restored.wrongCount <= 1, "At most the selected incorrect answer should be highlighted");

      await page.evaluate(() => window.scrollTo(0, 700));
      await page.reload({ waitUntil: "domcontentloaded" });
      const reloadScroll = await page.evaluate(() => window.scrollY);
      assert.equal(reloadScroll, 0, "A normal reload must reopen at the top of Home");

      // Saving one vocabulary word should update every copy of the shared daily goal,
      // and the same count must survive a full browser reload.
      await page.locator('[data-tab="tools"]').click();
      await page.locator("#vocabWord").fill("qa-mobile-" + width);
      await page.locator("#vocabMeaning").fill("परीक्षण शब्द");
      await page.locator("#saveVocab").click();
      const goalAfterSave = await page.locator('#dailyGoalText, [data-legacy-ref="dailyGoalText"]').allTextContents();
      assert.equal(goalAfterSave.length, 3, "Home, Practice and Tools must each show the shared daily goal");
      assert.ok(goalAfterSave.every((value) => value.includes("1/3")), "All daily-goal copies must update after a saved word");
      assert.equal(await page.locator("#progressWords").textContent(), "1", "The saved word must appear in progress totals");
      await page.reload({ waitUntil: "domcontentloaded" });
      const goalAfterReload = await page.locator('#dailyGoalText, [data-legacy-ref="dailyGoalText"]').allTextContents();
      assert.ok(goalAfterReload.every((value) => value.includes("1/3")), "The daily goal must remain consistent after refresh");
      assert.equal(await page.locator("#progressWords").textContent(), "1", "The vocabulary total must persist after refresh");

      const audio = await page.evaluate(async () => {
        const manifestResponse = await fetch("./audio/manifest.json");
        const manifest = await manifestResponse.json();
        const samplePath = Object.values(manifest)[0];
        const sampleResponse = await fetch(samplePath);
        const sampleBuffer = await sampleResponse.arrayBuffer();
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        const audioContext = new AudioContextClass();
        const decoded = await audioContext.decodeAudioData(sampleBuffer.slice(0));
        const opportunityClip = window.OfflineAudioLibrary?.find("Opportunity");
        await audioContext.close();
        return {
          clipCount: Object.keys(manifest).length,
          sampleStatus: sampleResponse.status,
          sampleType: sampleResponse.headers.get("content-type"),
          decodedDuration: decoded.duration,
          wordOfDayLookup: opportunityClip
        };
      });
      assert.ok(audio.clipCount >= 200, "The offline audio manifest must contain at least 200 clips");
      assert.equal(audio.sampleStatus, 200, "A bundled offline audio clip must be reachable");
      assert.ok(audio.sampleType?.startsWith("audio/"), "Bundled audio must be served with an audio content type");
      assert.ok(audio.decodedDuration > 0, "A bundled MP3 must decode as playable audio");
      assert.ok(audio.wordOfDayLookup, "The Word of the Day must resolve to an offline audio clip");

      results.push({ width, horizontalOverflow: "pass", navigation: "pass", bilingualLayout: "pass", quizPersistenceAndContrast: "pass", reloadPosition: "pass", offlineAudioAsset: "pass", audioClips: audio.clipCount });
      await context.close();
    }

    console.log("100NI mobile browser checks passed:");
    for (const result of results) console.log(JSON.stringify(result));
  } finally {
    await browser.close();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
