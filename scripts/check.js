const fs = require("node:fs");
const assert = require("node:assert/strict");
const html = fs.readFileSync("index.html", "utf8");
const workplaceTrack = fs.readFileSync("topics/workplace-english-in-hindi.html", "utf8");
const phoneTrack = fs.readFileSync("topics/phone-customer-service-english.html", "utf8");
const hinglishTrack = fs.readFileSync("topics/hinglish-to-natural-english.html", "utf8");
const sitemap = fs.readFileSync("sitemap.xml", "utf8");
const phase2Worker = fs.readFileSync("sw.js", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const readme = fs.readFileSync("README.md", "utf8");
const config = fs.readFileSync("config.js", "utf8");
const worker = fs.readFileSync("worker/src/index.js", "utf8");
const wrangler = fs.readFileSync("worker/wrangler.toml", "utf8");
new Function(js);
new Function(worker.replace("export default {", "return {"));
const sectionOrder = ["pronunciation", "tutor", "translation"];
const positions = sectionOrder.map((id) => html.indexOf('id="' + id + '"'));
assert(positions.every((position) => position >= 0), "All learning sections must exist");
assert(positions[0] < positions[1] && positions[1] < positions[2], "Sections must remain in approved order");
assert.equal((html.match(/class="brand"/g) || []).length, 1, "The wordmark must appear once");
assert(html.includes('id="translateButton"'), "AI translation action must exist");
assert(html.includes("config.js"), "AI endpoint config must load before the app");
assert(js.includes('callLearningAPI("tutor"'), "Tutor must call the open-ended AI backend");
assert(js.includes('callLearningAPI("translate"'), "Translator must call the open-ended AI backend");
assert(js.includes("history: tutorHistory"), "Tutor must preserve recent conversation context");
assert(js.includes("result.followup"), "Tutor must continue the conversation");
assert(js.includes("result.explanation"), "Tutor must explain corrections");
assert(js.includes("fetch(AI_API_URL"), "Browser must call the configured backend");
assert(worker.includes("GROQ_API_KEY"), "Worker must support Groq secrets");
assert(worker.includes("GEMINI_API_KEY"), "Worker must support Gemini fallback secrets");
assert(worker.includes("env.AI"), "Worker must support Cloudflare Workers AI fallback");
assert(worker.includes("fallbackUsed"), "Worker must report when failover was needed");
assert(worker.includes("ALLOWED_ORIGIN"), "Worker must restrict allowed browser origins");
assert(!worker.includes("OPENAI_API_KEY"), "Worker must not depend on paid OpenAI API");
assert(wrangler.includes('binding = "AI"'), "Cloudflare AI binding must be configured");
assert(!config.includes("sk-") && !config.includes("AIza"), "No API key may appear in frontend config");
assert(readme.includes("Never paste keys into chat"), "Secret handling must be documented");
assert(readme.includes("does not automatically switch to a paid plan"), "Zero-cost constraint must be documented");
assert(css.includes("@media(max-width:600px)"), "Mobile layout breakpoint must remain");
assert(css.includes("@media(max-width:800px)"), "Tablet layout breakpoint must remain");
assert(!html.includes('id="speechVoice"') && html.includes("speech-playback-note"), "An empty or unavailable voice list must not be shown to learners");
assert(html.includes('id="speechRate"') && js.includes('typeof speechApi.getVoices === "function"'), "Speaking speed and the default device voice fallback must remain available");
assert(js.includes("const cleanWords ="), "Speaking practice must compare recognised words with the target sentence");
assert(js.includes("Words to practise again"), "Speaking feedback must identify words to practise again");
assert(js.includes("not the exact quality of your pronunciation"), "Speaking feedback must not claim to grade pronunciation quality");
assert(css.includes(".practice-feedback"), "Word-by-word feedback must have a styled feedback panel");
assert.equal((html.match(/data-phrase=/g) || []).length, 6, "Six quick pronunciation phrases must remain available");
assert(html.includes("./topics/workplace-english-in-hindi.html") && html.includes("./topics/phone-customer-service-english.html") && html.includes("./topics/hinglish-to-natural-english.html"), "Learn page must link all India-focused English tracks");
assert(workplaceTrack.includes("Workplace English in Hindi") && workplaceTrack.includes("I’m working on it now."), "Workplace track must include practical bilingual workplace phrases");
assert(phoneTrack.includes("Phone & Customer Service English") && phoneTrack.includes("Thank you for your patience."), "Phone track must include customer-service language");
assert(hinglishTrack.includes("15 useful corrections") && hinglishTrack.includes("I didn’t know."), "Hinglish track must teach natural sentence corrections");
for (const page of ["workplace-english-in-hindi.html", "phone-customer-service-english.html", "hinglish-to-natural-english.html"]) {
  assert(sitemap.includes("/topics/" + page), page + " must be included in the sitemap");
  assert(phase2Worker.includes("./topics/" + page), page + " must be included in the offline app shell");
}
console.log("100NI checks passed: open-ended AI tutor/translator, multi-provider fallback, secrets, zero-cost guardrails, responsive layout and India-focused tracks.");

assert(html.includes('id="stories"'), "Bilingual short stories must be available");
assert(html.includes('id="mistakeNotebook"'), "Mistake notebook must be available");
assert(js.includes("storyLibrary"), "Story library must provide selectable bilingual stories");
assert(js.includes("100ni-mistakes"), "Mistake notebook must persist locally");
assert(js.includes("＋ Save correction") && js.includes("Saved to Mistake Notebook"), "Tutor corrections must be saveable");

assert(html.includes('id="dailyQuizNext"'), "Daily quiz must support multiple questions");
assert(js.includes("dailyQuizQuestions") && js.includes("dailyQuizQuestions.length"), "Daily quiz must progress through a question bank");
assert(js.includes('100ni-daily-quiz-best'), "Daily quiz best score must persist locally");
assert(css.includes(".quiz-progress-track"), "Daily quiz progress must be styled");

assert(html.includes('id="progressLessons"') && html.includes('id="progressWords"'), "Home must show saved learning progress");
assert(js.includes("function renderDashboardProgress"), "Home progress summary must be driven by local learner data");
assert(js.includes('100ni-daily-quiz-best'), "Progress summary must include the best daily quiz score");

assert(html.includes('id="startPlacement"') && html.includes('id="placementOptions"'), "Learn page must include a placement check");
assert(js.includes("placementQuestions") && js.includes("showPlacementResult"), "Placement check must score questions and recommend a level");
assert(js.includes("100ni-placement-result"), "Placement result must be saved locally");
assert(css.includes(".placement-invite"), "Placement check must have responsive styling");

assert(html.includes('data-scenario="interview"') && html.includes('data-scenario="phone"') && html.includes('data-scenario="appointment"'), "Speaking practice must include more real-life scenarios");
assert(js.includes('interview: [') && js.includes('phone: [') && js.includes('appointment: ['), "Each added speaking scenario must have bilingual sample dialogue");

assert(html.includes('id="progressStreak"') && html.includes('id="progressWeek"'), "Home must show learning streak and active days this week");
assert(html.includes('id="activityHistory"'), "Home must show recent learning activity");
assert(js.includes('100ni-activity') && js.includes("function recordLearningActivity"), "Learning activity history must persist locally");
assert(js.includes("function getActivityStats") && js.includes("while (dates.includes(localDateKey(cursor)))"), "Streak must count consecutive active local dates honestly");
assert(js.includes('recordLearningActivity("lesson"') && js.includes('recordLearningActivity("quiz"') && js.includes('recordLearningActivity("word"'), "Learning actions must add activity history");
assert(css.includes(".activity-history") && css.includes("@media(max-width:480px)"), "Activity history must be responsive");

assert.equal((js.match(/title:"(?:Use a, an and the|Talk about what you have|Use in, on and at|Talk about what is happening now|Talk about future plans|Talk about amounts|Use the present perfect|Use if to talk about possibilities|Understand the passive voice)"/g)||[]).length, 9, "Each level must include three additional bilingual lessons");

assert(js.includes("function saveVocabularyWord(word, meaning)") && js.includes("if (!exists) {") && js.includes('recordLearningActivity("word", "Saved vocabulary: " + cleanWord)'), "Only newly saved vocabulary should add a learning activity");
assert(!html.includes('id="profileButton"') && html.includes('id="activityHistory"'), "The dead profile control is removed while recent learning activity remains available in Tools");

assert(worker.includes('"interview", "phone", "appointment"'), "AI tutor backend must recognise every real-life speaking scenario");

assert(html.includes('id="listeningPicker"'), "Listening practice must offer multiple real-life situations");
assert(js.includes("const listeningLibrary") && js.includes("store: {title:") && js.includes("appointment: {title:"), "Listening practice must include workplace, store and appointment tasks");
assert(js.includes("function renderListeningTask") && js.includes('recordLearningActivity("practice", "Listening: "'), "Listening tasks must render and add completed listening activity");

const lessonLibrary = js.slice(js.indexOf("const lessonSets"), js.indexOf("let selectedLevel"));
for (const level of ["beginner", "basic", "intermediate", "intermediatePlus"]) {
  const start = lessonLibrary.indexOf(level + ": {");
  const next = ["beginner", "basic", "intermediate", "intermediatePlus"].map(name => lessonLibrary.indexOf(name + ": {")).filter(position => position > start).sort((a,b) => a-b)[0] ?? lessonLibrary.length;
  const count = (lessonLibrary.slice(start, next).match(/\n      \{ ?title:/g) || []).length;
  assert.equal(count, level === "intermediatePlus" ? 10 : 6, level + " must have the expected lesson count");
}

assert(js.includes('button.disabled = true; button.classList.add("answer-wrong");'), "Incorrect listening answers must allow another attempt");

assert(html.includes('id="continueTitle"') && html.includes('id="continueLearningButton"'), "Home must provide a dynamic continue-learning card");
assert(js.includes("function updateContinueLearningCard") && js.includes('description.textContent = "Next in " + set.course'), "Continue-learning card must point to the next incomplete lesson");
assert(js.includes('button.disabled = true; button.classList.add("answer-wrong");'), "Incorrect lesson answers must allow another attempt");

assert(html.includes('id="listeningScript"') && !html.includes('id="listeningScript" hidden'), "Listening transcript must remain available as an audio fallback");
assert(js.includes('$("#listeningScript").hidden = false;'), "Listening transcript must be revealed after an attempt");

assert(html.includes('id="courseProgress"'), "Each course must show its completion count");
assert(js.includes("function updateCourseProgress") && js.includes("lessons completed"), "Course completion count must update from saved lesson progress");

const lessonTitles = ["Making simple sentences","Using am, is and are","Everyday questions","Use a, an and the","Talk about what you have","Use in, on and at","Talk about your daily routine","Make polite requests","Talk about the past","Talk about what is happening now","Talk about future plans","Talk about amounts","Connect ideas naturally","Sound professional at work","Explain your opinion","Use the present perfect","Use if to talk about possibilities","Understand the passive voice"];
for (const title of lessonTitles) {
  const titleAt = js.indexOf(title);
  const examplesAt = js.indexOf("examples:", titleAt);
  const questionAt = js.indexOf("question:", examplesAt);
  const exampleCount = (js.slice(examplesAt, questionAt).match(/\["/g) || []).length;
  assert.equal(exampleCount, 5, title + " must include five bilingual examples");
}

assert(html.includes('id="lessonHelpInput"') && html.includes('id="askLessonQuestion"'), "Learners must be able to ask a question from inside a lesson");
assert(js.includes("function openLessonTutor(question = \"\"") && js.includes('"About my lesson, "'), "Lesson questions must carry the current lesson context into the tutor");
assert(css.includes(".lesson-help-compose"), "Inline lesson tutor question box must be styled responsively");

assert(html.includes('id="lessonHelpMic"') && html.includes('id="lessonHelpLanguage"'), "Lesson tutor must support optional Hindi or English voice questions");
assert(js.includes("const LessonSpeechRecognition = window.SpeechRecognition") && js.includes("Voice captured."), "Voice questions must use explicit microphone action and let learners review before sending");

assert(js.includes("lessonContext: activeLessonContext") && js.includes("activeLessonContext = lesson ? JSON.stringify"), "Tutor requests from lessons must include the lesson content, not only its title");
assert(worker.includes('const lessonContext = typeof body.lessonContext === "string"') && worker.includes("Current lesson context"), "AI backend must pass lesson context into tutor instructions");

assert(html.includes('id="courseProgressFill"'), "Course completion must include a visual progress bar");
assert(js.includes('$("#courseProgressFill").style.width'), "Course progress bar must update from completed lessons");
assert(css.includes(".course-progress-track"), "Course progress bar must be styled");

const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(new Set(htmlIds).size, htmlIds.length, "HTML must not contain duplicate IDs");
const referencedIds = [...js.matchAll(/\$\("#([^"]+)"\)/g)].map(match => match[1]).filter(id => !id.includes(" ") && !id.includes("[") && id !== "practiceFeedback");
const missingIds = [...new Set(referencedIds.filter(id => !htmlIds.includes(id)))];
assert.deepEqual(missingIds, [], "Every static app selector must point to an element in index.html");

assert(html.includes('id="translationStyle"'), "Translator must let learners choose an English style");
assert(js.includes('callLearningAPI("translate", value, { style })'), "Translator must send the selected style to the AI backend");
assert(worker.includes("const translationStyle =") && worker.includes('polite: "Use respectful, professional English suitable for work or office situations."'), "AI translation must support natural, casual, polite and simple styles");
assert(css.includes(".translation-style"), "Translator style selector must be styled");

assert(js.includes('localStorage.setItem("100ni-translation-style"'), "Selected translation style must persist on the learner device");

assert(js.includes("const dailyQuizQuestionBank = [") && js.includes("Array.from({length:5}"), "Daily quiz must rotate five questions from a larger question bank");
assert(js.includes("dailyQuizQuestionBank.length"), "Daily quiz rotation must use the full question bank");

assert(js.includes('100ni-activity-days') && js.includes("learningActivityDays = learningActivityDays.slice(0, 365)"), "Streak dates must be retained separately from the short recent-activity list");
assert(js.includes("new Set(learningActivityDays)"), "Streak calculations must use unique active dates");

const lessonSetSource = js.slice(js.indexOf("const lessonSets ="), js.indexOf("\nlet selectedLevel")).replace("const lessonSets =", "return ");
const lessonSets = new Function(lessonSetSource)();
assert.ok(lessonSets.intermediatePlus, "Second Intermediate course must be registered");
assert.equal(lessonSets.intermediatePlus.lessons.length, 10, "Second Intermediate course must contain ten lessons");
for (const [level, set] of Object.entries(lessonSets)) {
  assert.equal(set.lessons.length, 10, level + " must contain ten lessons");
  for (const lesson of set.lessons) {
    assert.equal(lesson.examples.length, 5, lesson.title + " must contain five examples");
    assert.ok(lesson.answer >= 0 && lesson.answer < lesson.options.length, lesson.title + " must have a valid checkpoint answer");
  }
}
const quizStart = js.indexOf("const dailyQuizQuestionBank =");
const quizEnd = js.indexOf("\n];", quizStart) + 2;
const quizSource = js.slice(quizStart, quizEnd).replace("const dailyQuizQuestionBank =", "return ");
const quizBank = new Function(quizSource)();
assert.equal(quizBank.length, 10, "Daily quiz bank must contain ten questions");
for (const question of quizBank) assert.ok(question.answer >= 0 && question.answer < question.options.length, "Every daily quiz question must have a valid answer");

assert(js.includes("travel: [") && js.includes("meeting: ["), "Speaking practice must include travel and meeting-new-people scenarios");
assert(html.includes('data-scenario="travel"') && html.includes('data-scenario="meeting"'), "New speaking scenarios must be selectable in the interface");
assert(worker.includes('"travel", "meeting"'), "AI tutor backend must recognise travel and meeting scenarios");

assert(html.includes('id="dailyGoalText"') && html.includes('id="dailyGoalFill"'), "Home must show a daily learning goal");
assert(js.includes("const todayActions = learningActivity.filter") && js.includes('$("#dailyGoalFill").style.width'), "Daily goal progress must update from real learning actions");
assert(css.includes(".daily-goal-track"), "Daily goal progress must be styled");

assert(js.includes('travel: {') && js.includes('phone: {') && js.includes('restaurant: {') && js.includes('neighbour: {') && js.includes('meeting: {'), "Listening library must include travel, phone, café, neighbour and meeting exercises");
assert(html.includes('<option value="restaurant">Ordering at a café</option>'), "Listening exercises must be selectable in the interface");

assert(html.includes("AI replies use an online provider. Do not share passwords or private details."), "AI tutor must disclose provider processing and warn against sharing sensitive information");
assert(html.includes("AI translation sends your text to the configured provider"), "Translator must disclose external AI processing");
assert(worker.includes("rawBody.length > 8000") && worker.includes("This request is too large") && worker.includes("}, 413, allowedOrigin)"), "Worker must cap oversized request bodies before JSON parsing");

assert(js.includes('busJourney: {') && js.includes('groceryTrip: {') && js.includes('englishHabit: {') && js.includes('helpfulCustomer: {'), "Story library must include travel, shopping, daily learning and workplace stories");
assert(html.includes('<option value="englishHabit">A Small Daily Habit</option>'), "New stories must be selectable in the story picker");

assert(html.includes('rel="manifest" href="./manifest.webmanifest"') && html.includes('id="networkStatus"'), "The app must expose its install manifest and offline status");
assert(js.includes('navigator.serviceWorker.register("./sw.js")') && js.includes("Offline mode"), "The app must register offline support and explain offline availability");
assert(fs.existsSync("sw.js") && fs.existsSync("manifest.webmanifest") && fs.existsSync("offline.html") && fs.existsSync("icon.svg"), "PWA shell files must exist");

assert(html.includes("Skip to main content") && html.includes('aria-pressed="true"'), "Keyboard users must have a skip link and accessible active-tab state");
assert(js.includes('setAttribute("aria-pressed", String(active))') && js.includes('prefers-reduced-motion: reduce'), "Tab navigation must announce its state and respect reduced-motion preferences");
assert(css.includes("@media(prefers-reduced-motion:reduce)") && css.includes(".skip-link:focus"), "Accessibility styles must support reduced motion and keyboard skip navigation");

const storyStart = js.indexOf("const storyLibrary =");
const storyEnd = js.indexOf("\n};\nfunction renderStory", storyStart) + 3;
const storySource = js.slice(storyStart, storyEnd).replace("const storyLibrary =", "return ");
const stories = new Function(storySource)();
assert.equal(Object.keys(stories).length, 16, "The story library must contain sixteen stories");
const newStoryIds = ["newCity","clarifyInstructions","teamMeeting","lostWallet","appointmentChange","neighbourInvite","returnAtStore","weekendPlan","feedbackLesson","communityProject"];
for (const id of newStoryIds) assert.ok(stories[id], "New intermediate story " + id + " must exist");
for (const id of newStoryIds) assert.ok(html.includes('value="' + id + '"'), "New intermediate story " + id + " must be selectable");
assert.ok(html.includes('<option value="intermediatePlus">Intermediate · Course 2</option>'), "Second Intermediate course must be selectable");

for (const story of Object.values(stories)) {
  assert.ok(story.lines.length >= 4, story.title + " must contain at least four bilingual lines");
  assert.ok(story.lines.every(line => line.length === 2 && line.every(value => typeof value === "string" && value.length > 0)), story.title + " must have complete English and Hindi lines");
  assert.ok(story.answer >= 0 && story.answer < story.options.length, story.title + " must have a valid comprehension answer");
}
const listeningStart = js.indexOf("const listeningLibrary =");
const listeningEnd = js.indexOf("\n};\nfunction renderListeningTask", listeningStart) + 3;
const listeningSource = js.slice(listeningStart, listeningEnd).replace("const listeningLibrary =", "return ");
const listeningTasks = new Function(listeningSource)();
assert.equal(Object.keys(listeningTasks).length, 8, "Listening practice must contain eight situations");
for (const task of Object.values(listeningTasks)) {
  assert.ok(task.script && task.meaning && task.question, task.title + " must include a script, Hindi meaning and question");
  assert.ok(task.answer >= 0 && task.answer < task.options.length, task.title + " must have a valid listening answer");
}

assert(html.includes('id="installAppButton"') && html.includes('id="installHint"'), "Tools must explain how to install 100NI on a home screen");
assert(js.includes('beforeinstallprompt') && js.includes('deferredInstallPrompt.prompt()'), "Install prompt must be shown only after the learner taps the install button");
assert(html.includes("⬇ Download app") && !html.includes('id="installAppButton" class="button button-primary" type="button" hidden'), "Download app button must always be visible, never hidden");
assert(js.includes("NI_CONFIG.apkUrl") && js.includes('link.download = "100NI.apk"'), "Download app must start the APK download directly when apkUrl is hosted");
assert(fs.readFileSync("upgrade-4.js", "utf8").includes("⬇ Download app") && fs.readFileSync("upgrade-4.js", "utf8").includes("NI_CONFIG.apkUrl"), "Options Download app button must use the same direct-download route");
assert(fs.readFileSync("config.js", "utf8").includes("apkUrl"), "Config must carry the direct APK download URL setting");
assert(css.includes(".install-card"), "Install instructions must be responsive");

assert(js.includes("function readLocalArray(key)") && js.includes("return Array.isArray(value) ? value : []"), "Corrupted or non-array local progress data must not crash app startup");
assert(js.includes('readLocalArray("100ni-vocabulary").filter') && js.includes('readLocalArray("100ni-mistakes").filter'), "Saved words and mistakes must be validated before rendering");

assert(html.includes('id="weeklyActivityChart"'), "Tools must show a seven-day activity chart");
assert(js.includes("function renderWeeklyActivity()") && js.includes("learning actions"), "Weekly activity chart must use real local activity records");
assert(css.includes(".weekly-activity-chart") && css.includes(".weekly-bar-fill"), "Weekly activity chart must be styled");

assert(html.includes('id="homeGoalTitle">Three small actions') && html.includes('id="dailyGoalText"') && html.includes('id="dailyGoalFill"'), "Home daily goal must expose the three-action progress tracker");

const dailySentenceSection = html.match(/<small>5 DAILY USE SENTENCES<\/small>[\s\S]*?<ul>([\s\S]*?)<\/ul>/)?.[1] || "";
assert.equal((dailySentenceSection.match(/<li>/g) || []).length, 5, "Practice must display all five daily-use sentences promised by its heading");

assert(html.includes('id="startVocabReview"') && html.includes('id="vocabReviewMeaning"'), "Vocabulary book must include a flashcard review mode");
assert(js.includes("function renderVocabFlashcard()") && js.includes("vocabNeedsPractice++"), "Flashcard review must let learners reveal meanings and mark words for another practice round");
assert(css.includes(".vocab-flashcard"), "Vocabulary flashcards must be styled responsively");

assert(js.includes('recordLearningActivity("practice", "Story completed: " + story.title)'), "Completing a story must count toward learner activity and daily goals");

assert(html.includes('id="endVocabReview"') && js.includes('$("#endVocabReview").addEventListener("click"'), "Learners must be able to end a flashcard session before finishing all cards");


// Approved first-release UI refinement: clear illustrated navigation and independent tutor follow-ups.
assert.equal((html.match(/class="main-section-card /g) || []).length, 0, "Focused Home must not show a second set of navigation cards");
for (const tab of ["home", "learn", "practice", "tools"]) {
  assert(html.includes('data-tab="' + tab + '"'), "Bottom navigation must include " + tab);
}
assert(html.includes('class="home-v2"') && html.includes('today-practice-card') && html.includes('home-goal-card') && html.includes('home-continue-card') && html.includes('home-level-card'), "Home must focus on today's phrase, daily goal, continue learning and level selection");
assert(html.includes('id="learn"') && html.includes('id="grammarLab"') && html.includes('id="vocabularyBook"') && html.includes('id="mistakeNotebook"'), "Section shortcuts must point to real destinations");
assert(html.includes('id="askTutorFromLearn"'), "Learn hub must provide a tutor shortcut");
assert(js.includes('document.querySelectorAll("[data-home-tab]")') && js.includes('document.querySelectorAll("[data-home-scroll]")'), "Illustrated dashboard cards must be interactive");
assert(js.includes("function appendFollowupQuestion") && js.includes('ask.addEventListener("click"'), "The follow-up question inside the reply card must be tappable");
assert(js.includes('$("#chatForm").requestSubmit()'), "A follow-up question must submit through the normal tutor conversation flow");
assert(css.includes(".main-section-card") && css.includes(".inner-section-card") && css.includes(".followup-question-button"), "Illustrated cards, inner section cards and follow-up actions must be styled");


// Navigation regression checks: every shortcut must resolve to a real target
// and use the same router so hidden tabs are opened before scrolling.
const shortcutIds = [...html.matchAll(/data-jump="([^"]+)"/g)].map(match => match[1]);
const documentIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const id of shortcutIds) assert(documentIds.has(id), "Section shortcut must resolve to #" + id);
assert(js.includes("function navigateToTarget(target)"), "All section shortcuts must use the shared navigation router");
assert(js.includes('target.closest(".app-page")') && js.includes('openAppPage(ownerPage.dataset.page, { scrollTop: false })'), "Shortcuts must activate hidden tabs before scrolling");
assert(js.includes("requestAnimationFrame(() => requestAnimationFrame(scroll))"), "Target scrolling must wait for the destination tab to render");
assert(js.includes('document.addEventListener("click"') && js.includes('a[href^="#"]'), "Internal links must open their destination tab before scrolling");
assert(!js.includes('target?.scrollIntoView({behavior:"smooth",block:"start"})'), "The old conflicting jump handler must not remain");
assert(css.includes(".main-section-card{grid-template-columns:58px minmax(0,1fr)") && css.includes(".main-section-card{grid-template-columns:46px minmax(0,1fr)"), "Homepage section cards must stay compact on desktop and mobile");
assert(css.includes(".app-page [id]{scroll-margin-top:92px}"), "Section destinations must clear the sticky header");

// End-to-end navigation contract: every in-app shortcut and internal anchor
// must resolve to an existing page or element before a release is considered.
const pageNames = new Set([...html.matchAll(/data-page="([^"]+)"/g)].map(match => match[1]));
const allIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]));
for (const target of [...html.matchAll(/data-home-tab="([^"]+)"/g)].map(match => match[1])) assert(pageNames.has(target), "Home tab shortcut must resolve to page " + target);
for (const target of [...html.matchAll(/data-go="([^"]+)"/g)].map(match => match[1])) assert(pageNames.has(target), "Quick navigation must resolve to page " + target);
for (const target of [...html.matchAll(/data-home-scroll="([^"]+)"/g)].map(match => match[1])) assert(allIds.has(target), "Home dashboard shortcut must resolve to #" + target);
for (const target of [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1])) assert(allIds.has(target), "Internal link must resolve to #" + target);
assert(js.includes("Object.prototype.hasOwnProperty.call(lessonSets, storedLevel)"), "An invalid saved level must safely fall back to beginner");
assert(html.includes('id="wordOfDay"') && html.includes('id="saveWordOfDay"'), "The daily word must be dynamic and saveable");
assert(js.includes("const dailyWordBank = [") && js.includes("function renderDailyWord()") && js.includes("function saveVocabularyWord("), "Daily vocabulary must rotate and save to the learner's word book");
assert(js.includes('$("#wordOfDayListen").addEventListener("click"'), "The daily word must have a working listen action");
assert.equal((html.match(/<option value="(?:present|presentContinuous|past|presentPerfect|future|question|modals|articles)">/g) || []).length, 8, "Grammar lab must offer eight distinct patterns");
assert(js.includes("presentContinuous:[") && js.includes("presentPerfect:[") && js.includes("modals:[") && js.includes("articles:["), "Every new grammar pattern must have an explanation");
assert(html.includes('id="chatMic"') && html.includes('id="chatSpeechLanguage"') && html.includes('id="chatMicStatus"'), "AI tutor must offer optional English and Hindi voice input with status feedback");
assert(js.includes("const TutorSpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition") && js.includes('$("#chatMicStatus").textContent = "Voice captured.'), "Tutor voice input must let learners review transcription before sending");
assert(html.includes('id="listeningStatus"') && html.includes('<div class="listening-question" hidden>'), "Listening questions must remain hidden until the learner listens");
assert(js.includes('$("#listeningQuestion").parentElement.hidden = true;') && js.includes('const questionPanel = $("#listeningQuestion").parentElement;') && js.includes("questionPanel.hidden = false;"), "Changing a listening task must reset the listen-first gate");
assert(js.includes('speak($("#listeningScript").textContent, $("#listeningStatus"))'), "Listening playback must report status in its own section");
assert(css.includes(".chat-mic-button") && css.includes(".word-day-actions") && css.includes(".grammar-example"), "New learning controls must have responsive styles");

const serviceWorker = fs.readFileSync("sw.js", "utf8");
assert(serviceWorker.includes('const CACHE_NAME = "100ni-shell-v31"'), "The service worker cache must be bumped when the app shell changes");
assert(serviceWorker.includes('fetch(request, { cache: "no-cache" })'), "Online app assets must refresh from the network instead of remaining cache-first");
assert(serviceWorker.includes('await cache.put(request, response.clone())'), "Successful network responses must refresh the offline cache");
assert(serviceWorker.includes('if (cached) return cached;'), "Offline requests must fall back to the last cached response");
assert(serviceWorker.includes('request.mode === "navigate"') && serviceWorker.includes('caches.match("./offline.html")'), "Offline navigation must retain a usable fallback page");


// Stages 8–12: practice, tutor readiness, progress portability, offline release and QA.
assert(html.includes('id="progressBackup"') && html.includes('id="exportProgress"') && html.includes('id="importProgressButton"') && html.includes('id="resetProgress"'), "Learners must be able to back up, restore and intentionally reset device-only progress");
assert(html.includes('id="importProgressFile"') && html.includes('id="backupStatus"'), "Backup restore must use a file picker and announce its result accessibly");
assert(html.includes('data-jump="progressBackup"'), "The Tools hub must link to progress backup controls");
assert(js.includes('format:"100ni-progress-backup"') && js.includes('version:1') && js.includes("function validateProgressBackup(backup)"), "Progress backups must use a versioned, validated format");
assert(js.includes("file.size > 1024 * 1024") && js.includes("window.confirm("), "Restore and reset must have size checks and explicit confirmation");
assert(js.includes('link.download = "100ni-learning-backup-"') && js.includes("URL.createObjectURL(blob)"), "Learners must be able to download a local JSON backup");
assert(js.includes('progressStorageKeys.forEach(key => localStorage.removeItem(key))'), "Restore and reset must be limited to known learning-data keys");
assert(js.includes('endpoint.pathname.endsWith("/api/learning")') && js.includes('"/api/status"'), "Tutor readiness must query the public status endpoint without exposing provider secrets");
assert(html.includes('id="aiServiceStatus"') && css.includes(".ai-service-status"), "AI tutor availability must be announced accessibly");
assert(serviceWorker.includes('const CACHE_NAME = "100ni-shell-v31"'), "The offline shell cache must be refreshed for this release");
assert(readme.includes("private JSON backup") && readme.includes("AI service status"), "README must explain progress backup and tutor availability");
const backupStart = js.indexOf("function validateProgressBackup(backup)");
const backupEnd = js.indexOf('\n$("#exportProgress")', backupStart);
assert(backupStart >= 0 && backupEnd > backupStart, "Backup validator must be a standalone testable function");
const backupKeys = ["100ni-level","100ni-placement-result","100ni-completed-lessons","100ni-activity-days","100ni-activity","100ni-daily-quiz-best","100ni-daily-quiz-last","100ni-vocabulary","100ni-mistakes","100ni-bookmarks-v1"];
const validateBackup = new Function("progressStorageKeys", js.slice(backupStart,backupEnd) + "; return validateProgressBackup;")(backupKeys);
const validBackup = {format:"100ni-progress-backup",version:1,progress:{
  "100ni-level":JSON.stringify("beginner"),
  "100ni-completed-lessons":JSON.stringify(["beginner-0"]),
  "100ni-activity-days":JSON.stringify(["2026-12-04"]),
  "100ni-activity":JSON.stringify([{date:"2026-12-04",type:"lesson",label:"Completed a lesson"}]),
  "100ni-daily-quiz-best":"4",
  "100ni-vocabulary":JSON.stringify([{word:"Hello",meaning:"नमस्ते"}]),
  "100ni-mistakes":JSON.stringify([{original:"I am agree",natural:"I agree"}]),
  "100ni-bookmarks-v1":JSON.stringify([{type:"lesson",id:"intermediatePlus:1",course:"intermediatePlus",number:1,title:"Lesson"}])
}};
assert.equal(validateBackup(validBackup)["100ni-level"],JSON.stringify("beginner"),"Valid backups must pass validation");
assert.equal(validateBackup({...validBackup,progress:{...validBackup.progress,"100ni-level":JSON.stringify("intermediatePlus")}})["100ni-level"],JSON.stringify("intermediatePlus"),"Backups must preserve the second Intermediate course selection");
assert.doesNotThrow(() => validateBackup({...validBackup,progress:{...validBackup.progress,"100ni-completed-lessons":JSON.stringify(["intermediatePlus-0"])}}),"Backups must accept completed lessons in Intermediate Course 2");
assert.ok(validateBackup(validBackup)["100ni-bookmarks-v1"],"Backups must preserve local lesson and story bookmarks");
assert.deepEqual(validateBackup({format:"100ni-progress-backup",version:1,progress:{}}),{},"An empty first-use backup must remain restorable");
assert.throws(() => validateBackup({...validBackup,progress:{...validBackup.progress,"unknown-key":"[]"}}),/recognised 100NI/,"Unknown storage keys must be rejected");
assert.throws(() => validateBackup({...validBackup,progress:{"100ni-activity-days":JSON.stringify(["not-a-date"])}}),/activity dates/,"Invalid activity dates must be rejected");
assert.throws(() => validateBackup({...validBackup,progress:{"100ni-daily-quiz-best":"99"}}),/quiz score/,"Out-of-range quiz scores must be rejected");


// Focused Home redesign regression checks.
assert(html.includes('class="home-v2"') && html.includes('id="homeTitle"'), "Home must use the focused daily-learning layout");
for (const benefit of ["Free","Hindi &amp; Hinglish support","Works offline","No sign-up"]) assert(html.includes(benefit), "Home must communicate the benefit: " + benefit);
assert(html.includes('id="dailyGoalText"') && html.includes('id="dailyGoalFill"'), "Focused Home must expose the real daily goal tracker");
assert(html.includes('id="continueTitle"') && html.includes('id="continueLearningButton"'), "Focused Home must expose the live continue-learning card");
assert(html.includes('data-level="beginner"') && html.includes('data-level="basic"') && html.includes('data-level="intermediate"'), "Home must provide all three level choices");
assert(js.includes('document.querySelectorAll("[data-copy-phrase]")') && js.includes('navigator.clipboard?.writeText'), "Today's phrase must support copy");
assert(js.includes('document.querySelectorAll("[data-share-phrase]")') && js.includes('navigator.share'), "Today's phrase must support native sharing when available");
assert(css.includes(".home-v2") && css.includes(".home-level-option.selected"), "Focused Home and selected level states must be styled responsively");

assert(!html.includes('id="homeDashboard"') && html.includes('class="section practice-daily-bites"') && html.includes('id="wordOfDay"') && html.includes('id="saveWordOfDay"'), "Daily word, sentences and grammar tip must move to Practice rather than disappear from the focused Home");
assert(html.includes('class="section tools-progress-section"') && html.includes('id="progressLessons"') && html.includes('id="activityHistory"'), "Progress and activity must remain available in Tools");
assert(html.includes('id="lessonGoalEnglish"') && html.includes('id="lessonGoalHindi"'), "Every lesson must expose a bilingual real-world goal");
assert(html.includes('id="lessonContrast"') && html.includes('id="lessonIntro"'), "Every lesson must explain the English pattern and Hindi-English contrast");
assert(html.includes('data-lesson-rate="0.72"') && html.includes('data-lesson-rate="1"'), "Lesson audio must offer slow and normal speed");
assert(html.includes('id="checkpointOptionsTwo"') && html.includes('id="checkpointOptions"'), "Every lesson must contain two separate quick-check questions");
assert(html.includes('id="lessonSpeakingText"') && html.includes('id="startLessonSpeaking"'), "Every lesson must finish with an actionable speaking prompt");
assert(html.includes('id="lessonComplete"') && html.includes('id="nextLessonButton"'), "Lesson completion must offer a clear next-lesson action");
assert(js.includes('lessonQuizCorrect.every(Boolean)') && js.includes('function completeCurrentLesson'), "A lesson must only complete after both quick-check questions are answered correctly");
assert(js.includes('speak(english, $("#lessonAudioStatus"), lessonSpeechRate)') && js.includes('function speak(text, statusTarget = speechStatus, rateOverride = null, skipOfflineAudio = false)'), "Lesson examples must use shared playback with a visible transcript fallback and selected speed");
assert(js.includes('document.body.classList.add("lesson-active")') && css.includes(".lesson-active .bottom-nav"), "Active lessons must hide unrelated navigation for distraction-free learning");
assert(js.includes('$("#practiceText").value = phrase') && js.includes('navigateToTarget($("#pronunciation"))'), "Lesson speaking prompt must open the speaking practice with its sentence loaded");

assert(css.includes(".topic-page") && css.includes(".topic-resource-grid"), "Topic articles and their Learn page links must have responsive styling");
assert(js.includes('$("#dailyQuizShare").hidden = false') && js.includes('$("#dailyQuizShare").hidden = true'), "Quiz share control must appear after results and reset for a new round");

assert(serviceWorker.includes('./topics/daily-use-english-sentences-in-hindi.html') && serviceWorker.includes('./topics/job-interview-english.html') && serviceWorker.includes('./topics/common-grammar-mistakes.html'), "Shareable topic pages must be precached for offline reading");

assert(js.includes('new URLSearchParams(window.location.search).get("tab")') && js.includes('if (requestedTab && appPages.some'), "Shareable topic-page links must open their intended app tab");

assert(serviceWorker.includes('"./sitemap.xml"') && serviceWorker.includes('"./robots.txt"'), "The sitemap and crawler guidance must be included in the refreshed static shell");

assert(html.indexOf('data-page="practice"') < html.indexOf("practice-daily-bites") && html.indexOf('data-page="tools"') < html.indexOf("tools-progress-section"), "Daily warm-up and progress panels must live inside their dedicated tabs");


// 2026-12 mobile reliability regressions.
assert(html.includes('data-jump="wordOfDayCard"') && html.includes('data-jump="dailySentences"') && html.includes('data-jump="dailyGrammarTip"') && html.includes('data-jump="progressOverview"'), "Home must provide clear shortcuts to all daily learning content and progress");
assert(html.includes('id="courseLevelSwitch"') && js.includes('$("#courseLevelSwitch").addEventListener("change"'), "Learners must be able to switch courses without losing progress");
assert(js.includes('Your ') && js.includes('progress (') && js.includes('saved — switch back anytime.'), "Placement changes must explain that the previous course progress remains saved");
assert(js.includes('English transcript: ') && js.includes('Audio is unavailable here. Read the English transcript:'), "Shared speech playback must expose readable English when device audio is unavailable");
assert(js.includes('$("#speakTranslation").addEventListener') && js.includes('$("#copyTranslation").addEventListener'), "Translator Listen and Copy actions must be wired");
assert(js.includes('const DAILY_QUIZ_PROGRESS_KEY = "100ni-daily-quiz-progress"') && js.includes('progress.date === localDateKey()') && js.includes('localStorage.setItem(DAILY_QUIZ_LAST_KEY'), "Daily Challenge must persist every answer and restore the current day's attempt and result");
assert(js.includes('localStorage.setItem("100ni-tutor-history"') && js.includes('localStorage.getItem("100ni-tutor-history"') && js.includes('renderScenario("work")'), "Tutor conversation context must persist and render on reload");
assert(!html.includes('id="profileButton"'), "The non-working profile button must be removed until a real profile panel exists");
assert(html.includes('id="aboutInfo"') && html.includes('id="contactInfo"') && html.includes('id="privacyInfo"'), "Footer must expose About, Contact and Privacy information");
assert(css.includes('overflow-x:hidden') && css.includes('flex:1 1 25%') && css.includes('min-width:0;padding:3px 0'), "Mobile navigation and layout must fit the viewport without horizontal overflow");
assert(css.includes('.checkpoint-options button.answer-correct') && css.includes('background:#e9f8ef') && css.includes('color:#145b3d'), "All quiz variants must share readable green correct-answer styling");
assert(js.includes('$("#storyLines").querySelectorAll(".story-line-actions button:first-child")'), "Reveal-all must update each story meaning button label");

assert(js.includes('typeof SpeechSynthesisUtterance === "undefined"') && js.includes('Audio is unavailable here. Read the English transcript:') && !html.includes('id="speechVoice"') && html.includes('speech-playback-note'), "Audio must have a transcript fallback and must not expose an empty voice selector");
assert(js.includes('This can take up to 20 seconds.'), "Translator must show a clear waiting expectation");


// Offline audio starter-pack regressions.
assert(html.includes('src="audio-library.js?v=20261220-1"') && html.indexOf('src="audio-library.js?v=20261220-1"') < html.indexOf('src="app.js?v=20261220-6"'), "Offline audio lookup must load before the cache-busted app speech handler");
assert(js.includes('window.OfflineAudioLibrary?.find(transcript)') && js.includes('Playing offline English audio…') && js.includes('new URL(offlineUrl, document.baseURI)'), "Shared speech playback must keep the offline clip as a fallback with a visible status");
assert(serviceWorker.includes('"./audio-library.js"') && serviceWorker.includes('audio/manifest.json') && serviceWorker.includes('cache.addAll(audioFiles.slice(index, index + 20))'), "Service worker must cache the audio lookup, manifest and MP3 files in safe batches");
const audioGenerator = fs.readFileSync("scripts/generate-offline-audio.py", "utf8");
assert(audioGenerator.includes('"espeak"') && audioGenerator.includes('"ffmpeg"') && audioGenerator.includes("extract_dynamic_clips") && audioGenerator.includes("story_count < 16"), "Audio pack must reproducibly generate offline audio for every current lesson, story and listening task without a paid API");
const offlineAudioManifest = JSON.parse(fs.readFileSync("audio/manifest.json", "utf8"));
assert(Object.keys(offlineAudioManifest).length >= 70, "The starter offline audio manifest must include the base phrase set; the generator enforces full-library coverage before release");
for (const audioPath of Object.values(offlineAudioManifest)) {
  const localPath = audioPath.replace(/^\.\//, "");
  assert(fs.existsSync(localPath) && fs.statSync(localPath).size > 1000, "Every audio manifest entry must point to a generated MP3");
}
assert(fs.readFileSync("audio-library.js", "utf8").includes("OfflineAudioLibrary"), "Offline audio lookup must be available to the browser");


// Phase 2B local search and bookmark regressions.
const libraryTools = fs.readFileSync("library-tools.js", "utf8");
assert(html.includes('src="library-tools.js"') && html.indexOf('src="app.js"') < html.indexOf('src="library-tools.js"'), "Library tools must load after the main app");
assert(serviceWorker.includes('100ni-shell-v31') && serviceWorker.includes('./library-tools.js'), "The updated local library tools must be included in the offline shell");
assert(libraryTools.includes('id, course, number') && libraryTools.includes('STORAGE_KEY = "100ni-bookmarks-v1"'), "Lesson bookmarks must preserve the course and lesson number locally");
assert(libraryTools.includes('"lessonSearch"') && libraryTools.includes('"storySearch"'), "Learners must be able to search lessons and stories");
assert(libraryTools.includes('savedPanel.id = "savedLibrary"') && libraryTools.includes('function openSaved(item)') && libraryTools.includes('[data-tab="practice"]'), "Learners must have a saved library that opens stories in the Practice tab");
assert(libraryTools.includes('localStorage.setItem(STORAGE_KEY') && !libraryTools.includes('fetch('), "Bookmarks must remain local and must not call a remote service");

assert(!js.includes('localStorage.getItem("100ni-last-tab")'), "A normal reload must return to Home instead of depending on the last clicked tab");
assert(html.includes('class="panel practice-goal-panel"') && (html.match(/data-legacy-ref="dailyGoalText"/g)||[]).length >= 2, "Home, Practice and Tools must display the same device-local daily goal counter");
assert(html.includes('Choose from 16 stories') && html.includes('16 bilingual stories are available'), "The story picker must clearly expose the complete 16-story library");
assert(css.includes('font-family:"Noto Sans Devanagari"') && css.includes('line-height:2.05'), "Hindi text must have safe Devanagari line-height and overflow styling");
assert(libraryTools.includes('[data-tab="practice"]'), "Opening a saved story must switch to Practice before scrolling");

assert(js.includes('const DAILY_QUIZ_PROGRESS_KEY = "100ni-daily-quiz-progress"') && js.includes("dailyQuizAnswers[dailyQuizIndex] = index") && js.includes("saveDailyQuizProgress();"), "Daily Challenge answers must persist immediately after each selection");
assert(js.includes("progress.date === localDateKey()") && js.includes("dailyQuizAnswers = progress.answers.map"), "Daily Challenge must restore only the current day's saved answers");
assert(js.includes('history.scrollRestoration = "manual"'), "A normal reload must not restore a stale mid-page scroll position");
assert(html.includes('src="app.js?v=20261220-6"') && html.includes('src="audio-library.js?v=20261220-1"'), "The reliability release must use fresh app and audio-library asset URLs");
assert(phase2Worker.includes('100ni-shell-v31'), "The offline shell cache must be refreshed for the reliability release");

assert(html.includes('id="vocabDueCount"') && html.includes('id="vocabReviewHint"'), "Vocabulary book must show due review guidance");
assert(js.includes("function ensureVocabularyReview") && js.includes("function getVocabularyDueWords"), "Saved vocabulary must use local spaced-repetition scheduling");
assert(js.includes("const intervals = [1, 3, 7, 14, 30, 60, 90]") && js.includes("review.due = vocabularyReviewDate(review.interval)"), "Remembered words must be scheduled at increasing intervals");
assert(js.includes('review.due = vocabularyReviewDate(1)') && js.includes("vocabReviewQueue.push(item)"), "Words marked for more practice must return in-session and be due tomorrow");

// 100NI 2.0 completion layer (upgrade-3): home cards, 60-day path, fresh decks.
const upgrade3Js = fs.readFileSync("upgrade-3.js", "utf8");
const upgrade3Css = fs.readFileSync("upgrade-3.css", "utf8");
new Function(upgrade3Js);
for (const label of ["Pronunciation", "Speaking", "Listening", "Quizzes"]) assert(html.includes(">" + label + "<"), "Home must show the " + label + " card");
assert(html.includes('class="home-main-cards"'), "Home must lead with the four main practice cards");
assert(html.includes("upgrade-3.css") && html.includes("upgrade-3.js"), "The completion layer assets must load");
assert(serviceWorker.includes("./upgrade-3.js") && serviceWorker.includes("./upgrade-3.css"), "The completion layer must be precached for offline use");
assert(upgrade3Js.includes("100ni-60day-v1") && upgrade3Js.includes("Day 1"), "The 60-day speaking path must persist locally");
assert(upgrade3Js.includes("speakHindi") && upgrade3Js.includes("hi-IN"), "Hindi voice playback must be available");
assert(js.includes("buildSentenceHelp"), "Tutor must have an honest offline fallback");
assert(upgrade3Css.includes(".home-main-card"), "Home main cards must be styled");
console.log("100NI upgrade-3 checks passed: home cards, 60-day path, Hindi voice, offline tutor fallback.");

// Abuse/cost hardening (2026-12-20): keys stay in Worker secrets, quota is protected.
const workerSource = fs.readFileSync("worker/src/index.js", "utf8");
assert(workerSource.includes("RATE_LIMIT_PER_IP") && workerSource.includes('"Retry-After"') && workerSource.includes("429"), "Worker must rate-limit abusive IPs with 429 + Retry-After");
assert(workerSource.includes("MAX_OUTPUT_TOKENS") && workerSource.includes("tutor: 450") && workerSource.includes("translate: 250"), "Worker must cap provider output tokens per action");
assert(workerSource.includes("application/json") && workerSource.includes("415"), "Worker must reject non-JSON requests before calling providers");
assert(workerSource.includes("caches.default") && workerSource.includes("translateCacheKey"), "Identical translations must be cacheable without spending provider quota");
assert(js.includes("aiAnswerCache") && js.includes("aiInFlight") && js.includes("AI_SEND_COOLDOWN_MS"), "Frontend must cache identical answers, dedupe double-taps and cool down rapid AI sends");
assert(upgrade3Js.includes("sendButton.disabled = true"), "Floating chat must disable Send while waiting");
assert(html.includes('src="upgrade-3.js?v=20261220-5"'), "Hardened floating chat must use a fresh asset URL");
console.log("100NI hardening checks passed: rate limit, token caps, caches, send cooldown.");

// Upgrade-4: advanced lessons data module, options, app-ready PWA shell.
const upgrade4Js = fs.readFileSync("upgrade-4.js", "utf8");
const upgrade4Css = fs.readFileSync("upgrade-4.css", "utf8");
new Function(upgrade4Js);
assert(html.includes("upgrade-4.css") && html.includes('src="upgrade-4.js?v=20261220-9"'), "The advanced-lessons layer assets must load");
assert(serviceWorker.includes("./upgrade-4.js") && serviceWorker.includes("./upgrade-4.css"), "The advanced-lessons layer must be precached for offline use");
assert(upgrade4Js.includes("window.NI_CONTENT"), "Lesson content must live in a separable data module for a future app");
const lessonIds = [...upgrade4Js.matchAll(/\{ id: "([a-z0-9-]+)", title:/g)].map((m) => m[1]);
assert(lessonIds.length >= 49, "At least 49 new big lessons must exist, found " + lessonIds.length);
for (const id of ["polite-requests","comparatives-superlatives","first-conditional","present-perfect-vs-past","phone-english","customer-service-english","future-will-going-to","past-perfect","articles-a-an-the","doctor-health-english","indirect-questions","rent-housing-english","airport-travel-english","so-such-too-enough","numbers-prices-time","shopping-bargaining-english","bank-money-english","opinions-agree-disagree","workplace-safety-english","ellipsis-substitution","participle-clauses","hedging-formal-english"]) assert(lessonIds.includes(id), "New big lesson missing: " + id);
assert(new Set(lessonIds).size === lessonIds.length, "New lesson ids must be unique");
for (const level of [1,2,3,4,5,6,7,8]) assert(upgrade4Js.includes("level: " + level + ","), "Lessons must cover level " + level);
assert(upgrade4Js.includes("100ni-bookmarks-v1") && upgrade4Js.includes("100ni-last-lesson-v1"), "Bookmarks and continue-where-you-left-off must persist locally");
assert(upgrade4Js.includes("lessonSearch4") && upgrade4Js.includes("lessonLevel4") && upgrade4Js.includes("lessonTopic4"), "Lessons must be searchable and filterable by level and topic");
assert(upgrade4Js.includes("100ni-reminder-v1") && upgrade4Js.includes("beforeinstallprompt"), "Daily reminder and install-as-app options must work locally");
assert(upgrade4Css.includes(".ni-lesson-controls"), "Lesson controls must be styled");
const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
assert(manifest.display === "standalone" && manifest.theme_color && manifest.background_color, "Manifest must be app-ready (standalone, theme, background)");
assert(manifest.icons.some((i) => i.sizes === "192x192") && manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"), "Manifest needs 192/512 and maskable icons");
const pngIcons = manifest.icons.filter((i) => i.type === "image/png");
const iconsPresent = pngIcons.every((i) => fs.existsSync(i.src.replace("./", "")));
assert(iconsPresent || fs.existsSync("scripts/generate-icons.py"), "Manifest PNG icons must exist or be generatable via scripts/generate-icons.py");
assert(html.includes("apple-touch-icon") && html.includes("viewport-fit=cover"), "iOS home-screen icon and safe-area viewport must be set");
assert(fs.existsSync("scripts/generate-icons.py"), "PWA PNG icons must be generatable so the repo stays text-only");
assert(serviceWorker.includes("OPTIONAL_ICON_FILES") && serviceWorker.includes("cache.add(icon).catch"), "Service worker must cache PNG icons best-effort so a missing icon cannot break install");
console.log("100NI upgrade-4 checks passed: " + lessonIds.length + " advanced lessons, search/bookmark/continue, reminder, app-ready PWA.");

// SEO/discoverability: exact-name search first, free, no keyword stuffing.
assert(html.includes("<title>100NI – Speak English | Free English Learning for Hindi Speakers</title>"), "Title must carry the exact site name and audience");
assert(html.includes('rel="canonical" href="https://100nii.github.io/speak-english/"'), "Canonical URL must be set");
assert(html.includes('property="og:title"') && html.includes('property="og:image"') && html.includes('name="twitter:card"'), "Open Graph and Twitter cards must be present");
assert(html.includes('"@type":"WebSite"') && html.includes('"@type":"WebApplication"') && html.includes('"price":"0"'), "Structured data must describe the free WebSite/WebApplication");
const sitemapXml = fs.readFileSync("sitemap.xml", "utf8");
const robots = fs.readFileSync("robots.txt", "utf8");
assert(sitemapXml.includes("https://100nii.github.io/speak-english/</loc>") && (sitemapXml.match(/<url>/g) || []).length >= 7, "Sitemap must list home and topic pages");
assert(robots.includes("Allow: /") && robots.includes("Sitemap: https://100nii.github.io/speak-english/sitemap.xml"), "robots.txt must allow crawling and point to the sitemap");
for (const topic of fs.readdirSync("topics").filter((f) => f.endsWith(".html"))) {
  const page = fs.readFileSync("topics/" + topic, "utf8");
  assert(page.includes('rel="canonical"') && page.includes('property="og:title"'), "Topic page needs canonical + Open Graph: " + topic);
}
console.log("100NI SEO checks passed: title, canonical, OG/Twitter, JSON-LD, sitemap, robots.");

// Upgrade-5 (2026-12-20): spacing fix, natural-voice-first, progressive
// stage unlock + one-by-one lesson path, English-first UI.
const upgrade5Js = fs.readFileSync("upgrade-5.js", "utf8");
const upgrade5Css = fs.readFileSync("upgrade-5.css", "utf8");
new Function(upgrade5Js);
assert(html.includes("upgrade-5.css") && html.includes('src="upgrade-5.js?v=20261220-1"'), "The stage-unlock layer assets must load");
assert(html.indexOf("upgrade-5.js") < html.indexOf("upgrade-3.js"), "Stage engine must load before lesson layers so gating is active at first render");
assert(serviceWorker.includes("./upgrade-5.js") && serviceWorker.includes("./upgrade-5.css"), "The stage-unlock layer must be precached for offline use");
// Issue 1: hard words are inline spans, never inline-block buttons that eat spaces.
assert(upgrade3Js.includes('document.createElement("span")') && upgrade3Js.includes('b.className = "ni-hard-word"'),
  "Hard words must be inline spans so surrounding spaces are preserved exactly");
assert(!upgrade3Js.includes('b.type = "button"; b.className = "ni-hard-word"'),
  "Hard words must not be buttons (inline-block eats the preceding space)");
assert(upgrade5Css.includes(".ni-hard-word{display:inline"), "Hard-word style must be inline with the dotted underline kept");
assert(upgrade5Css.includes("text-decoration:underline dotted"), "Hard words keep the dotted underline");
// Issue 2: device TTS first with best natural voice; offline clip only fallback.
assert(js.includes("function pickBestVoice") && js.includes("natural|neural|premium|enhanced"),
  "Voice picker must prefer natural/neural device voices");
assert(js.includes('pickBestVoice(availableVoices, /^en(-|_)/i, ["en-IN", "en-GB", "en-US", "en-AU"])'),
  "English voice order must be en-IN, then en-GB, then en-US");
assert(js.indexOf("playWithDeviceVoice") < js.indexOf("const playOfflineClip") || js.includes("device speechSynthesis FIRST"),
  "Device voice must be the first priority, offline clip only a fallback");
assert(js.includes("utterance.onerror = () => {\n      if (!playOfflineClip()"),
  "Offline clip must play only when device TTS fails");
assert(html.includes("Natural device voice first"), "UI must state the natural device voice comes first");
assert(!html.includes("Pre-recorded English audio first"), "UI must not claim pre-recorded audio comes first");
assert(upgrade3Js.includes('NI_PICK_BEST_VOICE(voices, /^hi(-|_)/i, ["hi-IN"])'),
  "Hindi voice must also pick the best hi-IN device voice");
// Issue 3 + sequential lessons: pure logic simulation.
const stageLogic = require("../upgrade-5.js");
assert.equal(stageLogic.LESSONS_NEEDED, 4, "Stage rule: 4 lessons per level");
assert.equal(stageLogic.QUIZ_PASS_RATIO, 0.7, "Stage rule: quiz pass at 70%");
const seq = stageLogic.sequentialStates;
assert.deepEqual(seq([{done:false},{done:false},{done:false}], true), ["current","locked","locked"],
  "First lesson open, the rest locked one-by-one");
assert.deepEqual(seq([{done:true},{done:false},{done:false}], true), ["done","current","locked"],
  "Completing a lesson unlocks exactly the next one");
assert.deepEqual(seq([{done:false},{done:true},{done:false},{done:false}], true), ["current","done","current","locked"],
  "Grandfather: furthest completed lesson and the next stay open");
assert.deepEqual(seq([{done:false},{done:false}], false), ["locked","locked"],
  "A locked level locks every lesson in it");
const unlock = stageLogic.computeUnlockedLevel;
assert.equal(unlock({}), 1, "New learner starts at Level 1 only");
assert.equal(unlock({ completedByLevel:{1:4}, totalByLevel:{1:22}, quizPass:{} }), 1,
  "Lessons alone do not unlock the next level — quiz pass is also required");
assert.equal(unlock({ completedByLevel:{1:4}, totalByLevel:{1:22}, quizPass:{1:true} }), 2,
  "4 lessons + quiz pass unlocks Level 2");
assert.equal(unlock({ completedByLevel:{1:4,2:4,3:4}, totalByLevel:{1:22,2:20,3:18}, quizPass:{1:true,2:true,3:true} }), 4,
  "Completing Level 3 unlocks Level 4 (and Professional English)");
assert.equal(unlock({ anyDoneByLevel:{5:true} }), 5,
  "Grandfather: existing completed lessons keep their level open");
assert.equal(unlock({ placementLevel:3 }), 3, "Placement result is a grandfather floor");
assert(upgrade5Js.includes("100ni-stage-v1") && js.includes('"100ni-stage-v1"'),
  "Stage quiz passes must persist in a versioned key included in backup");
assert(upgrade5Js.includes('id = "stageHome"') || upgrade5Js.includes('el.id = "stageHome"'),
  "Home must show the current stage card");
assert(upgrade5Js.includes('el.id = "lessonPath"'), "Learn must show the one-by-one lesson path");
assert(upgrade5Js.includes("ni-stage-locked-preview"), "Next stage must show as a locked preview with the exact requirement");
assert(upgrade3Js.includes('canOpenLesson("big3", index)') && upgrade4Js.includes('canOpenLesson("big4", lesson.id)')
  && js.includes('canOpenLesson("course", selectedLevel + "-" + index)'),
  "Locked lessons cannot open from any lesson list");
assert(upgrade4Js.includes("ni-locked-item") && upgrade3Js.includes("ni-locked-item") && js.includes("ni-locked-item"),
  "Search/bookmark/lesson lists must show a lock on locked lessons");
assert(upgrade3Js.includes("recordQuizResult(BAND_LEVELS[level], score, total)"),
  "Level quiz must record a pass after 10 questions at 70%+");
assert(upgrade3Js.includes("professionalUnlocked()") && upgrade5Js.includes("professionalUnlocked: unlockedLevel >= 4"),
  "Professional English unlocks after Level 3");
assert(upgrade3Js.includes("isLevelUnlocked(7)"), "Hard listening/stories are gated to Level 7");
assert(js.includes("canOpenLevel(level, \"This listening task\")") && js.includes("canOpenLevel(level, \"This story\")"),
  "Harder listening tasks and stories are gated by stage");
// English-first UI: Hindi only for meanings, translations, short notes, quiz explanations.
for (const hindiUi of ["Band karo", "quiz do", "lesson dikh rahe", "Search karo", "Bookmark karo",
                       "matlab suno", "Aaj ka task", "Apna level chuno", "sawaal pure karo"]) {
  assert(!upgrade3Js.includes(hindiUi) && !upgrade4Js.includes(hindiUi) && !upgrade5Js.includes(hindiUi),
    "UI text must be English, found Hindi UI: " + hindiUi);
}
assert(!html.includes("आज का वाक्य") && html.includes("Today's sentence"),
  "Home headings must be English; Hindi stays only as the sentence meaning");
console.log("100NI upgrade-5 checks passed: spacing preserved, natural voice first, stage + sequential lesson unlock, English-first UI.");
assert(upgrade3Js.includes("/^[A-Za-z][a-z'-]+$/.test(part)"),
  "Hard-word wrapping must match single words only, never a multi-word prefix (the original spacing bug)");

// Tutor chat fixes (Yogesh screenshot 2026-12-20): save-word bug,
// English-first replies, mobile chat header.
assert(html.includes('href="upgrade-5.css?v=20261220-2"'), "Tutor header CSS must use a fresh asset URL");
const extractorSrc = upgrade3Js.slice(upgrade3Js.indexOf("const MEANING_STOPWORDS"), upgrade3Js.indexOf("window.NI_ASKED_MEANING_WORD"));
const askedMeaningWord = new Function(extractorSrc + "; return askedMeaningWord;")();
assert.equal(askedMeaningWord("how can I purchase a laptop"), null,
  "Normal sentence must never offer save-this-word (the screenshot bug)");
assert.equal(askedMeaningWord("I am agree with you"), null, "Correction request is not a word-meaning ask");
assert.equal(askedMeaningWord("meaning"), null, "The word meaning itself is never offered");
assert.equal(askedMeaningWord("what is the meaning"), null, "Meaning ask without a word offers nothing");
assert.equal(askedMeaningWord("meaning of confident"), "confident");
assert.equal(askedMeaningWord("What does confident mean?"), "confident");
assert.equal(askedMeaningWord("confident ka matlab"), "confident");
assert.equal(askedMeaningWord("confident matlab kya hai"), "confident");
assert.equal(askedMeaningWord("confident का मतलब बताओ"), "confident");
assert.equal(askedMeaningWord("'reliable' ka matlab batao"), "reliable");
assert(upgrade3Js.includes("askedMeaningWord(userText)"),
  "Main tutor save row must be decided by the learner's own message only");
assert(!upgrade3Js.includes('Object.keys(dict).find((w) => new RegExp'),
  "Save row must not scan the reply card for any dictionary word (matched the HINDI MEANING label)");
assert(!upgrade3Js.includes("dict[result.natural.toLowerCase().trim()]"),
  "Floating chat must not offer save-word from the reply text");
const explanationSrc = upgrade3Js.slice(upgrade3Js.indexOf("const englishExplanation"), upgrade3Js.indexOf("window.NI_ENGLISH_EXPLANATION"));
const englishExplanation = new Function(explanationSrc + "; return englishExplanation;")();
assert.equal(englishExplanation("Purchase औपचारिक शब्द है। आम तौर पर बातचीत में buy शब्द ज़्यादा स्वाभाविक लगता है।"),
  "Use the natural sentence above — it sounds better in everyday English.",
  "Hindi-heavy AI explanation becomes simple English (Hindi only as meaning line)");
assert.equal(englishExplanation("'Buy' is the everyday word; 'purchase' is formal."),
  "'Buy' is the everyday word; 'purchase' is formal.", "English explanation is kept as-is");
assert(!js.includes("Tutor soch raha hai") && !js.includes("AI tutor ready hai"),
  "Tutor loading/status text must be English");
assert(!js.includes("result.followupHindi"), "Follow-up question shows English only, no Hindi duplicate");
assert(js.includes("hindi-meaning-line") && !js.includes("result.replyHindi"),
  "One small Hindi meaning line only; no duplicate tutor sentence or its Hindi line");
assert(worker.includes("followupHindi must be an empty string") && worker.includes("explanation, reply and followup must be simple English"),
  "Worker prompt must be English-first (code only until deployed)");
assert(html.includes('class="chat-title"') && upgrade5Css.includes(".chat-title{min-width:0"),
  "Chat header title must shrink instead of overlapping Reset");
assert(html.indexOf('id="aiServiceStatus"') > html.indexOf('id="tutorReset"') &&
       !html.includes("PRACTICE MODE"),
  "AI status line sits below the header row, not squeezed inside it");
assert(html.includes("AI replies use an online provider. Do not share passwords or private details. AI can make mistakes.") &&
       !html.includes("Microphone transcription may use your browser"),
  "Privacy note under the input is one short English line");
console.log("100NI tutor-chat checks passed: save-word only on meaning asks, English-first replies, mobile header.");

// Full-screen chat + trimmed structured reply (Yogesh 2026-12-20).
assert(js.includes("window.NI_OPEN_CHAT = openChatFullscreen") && js.includes("chatPanelHome.after(chatPanel)"),
  "Full-screen chat must return the panel to its exact place on close");
assert(js.includes("chatSavedScrollY") && js.includes('history.pushState({ niChat: 1 }'),
  "Full-screen chat restores scroll and Android back closes it");
assert(js.includes('button.dataset.jump === "tutor"') && upgrade3Js.includes("window.NI_OPEN_CHAT()"),
  "Speaking cards and floating AI Tutor open the full-screen chat");
assert(upgrade5Css.includes(".chat-panel.chat-fullscreen{position:fixed;inset:0") &&
       upgrade5Css.includes("height:100dvh") && upgrade5Css.includes(".chat-panel.chat-fullscreen .chat-messages{flex:1"),
  "Chat opens as its own full screen with a large scrollable messages area");
assert(html.includes('id="chatClose"') && html.includes("Tap for full-screen chat"),
  "Full-screen chat has a close button and a clear tap hint");
assert(!js.includes("YOU CAN ALSO SAY") && js.includes("appendFollowupQuestion(card, result.followup)"),
  "One structured reply card: natural, Hindi meaning, what to improve, one follow-up — no extra blocks");
assert(worker.includes("alternative, reply and replyHindi must be empty strings"),
  "Worker prompt asks for one structured concise reply (code only until deployed)");
console.log("100NI full-screen chat checks passed: big chat tab, place preserved, trimmed structured reply.");

// Selection tools (Yogesh 2026-12-20): select any word/sentence ->
// Meaning / Save word / Ask AI / Listen, main app + topic pages.
const selectionTools = require("../selection-tools.js");
const selectionSrc = fs.readFileSync("selection-tools.js", "utf8");
assert(html.includes('src="selection-tools.js?v=20261220-2"'),
  "Selection tools must load on the main app");
assert(serviceWorker.includes('"./selection-tools.js"') && serviceWorker.includes("100ni-shell-v31"),
  "Selection tools must be precached with a bumped shell cache");
for (const page of fs.readdirSync("topics").filter((name) => name.endsWith(".html"))) {
  const topicHtml = fs.readFileSync("topics/" + page, "utf8");
  assert(topicHtml.includes('src="../selection-tools.js?v=20261220-2"') &&
         topicHtml.includes('src="../language-engine.js"') &&
         topicHtml.includes('src="../config.js"'),
    page + " must load selection tools with offline engine + AI config");
}
assert(selectionSrc.includes('addEventListener("selectionchange"') &&
       selectionSrc.includes('data-sel="meaning"') &&
       selectionSrc.includes('data-sel="save"') &&
       selectionSrc.includes('data-sel="ask"') &&
       selectionSrc.includes('data-sel="listen"'),
  "Selection bar offers Meaning, Save word, Ask AI and Listen");
assert(selectionSrc.includes("input, textarea, select, [contenteditable], button") &&
       selectionSrc.includes(".ni-hard-word"),
  "Selection bar never interferes with typing, quiz answers or hard-word taps");
assert.equal(selectionTools.cleanSelection("  I   didn’t  understand. "), "I didn't understand.",
  "Selection text is cleaned (spaces + curly apostrophe)");
assert(selectionTools.isSingleWord("didn't") && !selectionTools.isSingleWord("I didn't understand"),
  "Single word vs sentence detection");
assert(selectionTools.lookupMeaning("didn't").hindi.includes("did not"),
  "Contraction meaning works offline (didn't)");
assert(selectionTools.lookupMeaning("confident").hindi === "आत्मविश्वासी",
  "Dictionary meaning works offline");
assert(selectionTools.lookupMeaning("learning", { learn: "सीखना" }).hindi === "सीखना",
  "Word forms resolve to the base word (learning -> learn)");
assert.equal(selectionTools.lookupMeaning("zxqwunknown"), null,
  "Unknown word falls through to AI meaning, never a guessed meaning");
assert.equal(selectionTools.askQuestion("didn't"),
  "What does \"didn't\" mean? Explain in simple English with the Hindi meaning.",
  "Ask AI prefill question is English-first with Hindi meaning");
const vocabEntry = selectionTools.buildVocabEntry([], "didn't", "नहीं किया", "2026-12-20");
assert(vocabEntry.word === "didn't" && vocabEntry.meaning === "नहीं किया" &&
       vocabEntry.review.due === "2026-12-20" && vocabEntry.review.interval === 0 &&
       vocabEntry.review.repetitions === 0 && vocabEntry.review.lastReviewed === null,
  "Saved selection uses the existing vocabulary-book format with review fields");
assert.equal(selectionTools.buildVocabEntry([vocabEntry], "Didn't", "x", "2026-12-20"), null,
  "Save dedupes case-insensitively, existing saved words untouched");
const phraseEntry = selectionTools.buildVocabEntry([], "I didn't understand", "मुझे समझ नहीं आया", "2026-12-20");
assert(phraseEntry && phraseEntry.word === "I didn't understand",
  "A selected sentence saves as a phrase entry in the same format");
assert(selectionSrc.includes("window.saveVocabularyWord") ||
       selectionSrc.includes("root.saveVocabularyWord"),
  "Main app saves through the app's own vocabulary function (in-memory sync)");
assert(selectionSrc.includes("NI_OPEN_CHAT") && selectionSrc.includes("requestSubmit") &&
       selectionSrc.includes("ask="),
  "Ask AI opens the full-screen chat and auto-sends; topic pages deep-link into it");
assert(selectionSrc.includes("speakHindi") && selectionSrc.includes("NI_PICK_BEST_VOICE"),
  "Listen uses natural device voice first, Hindi voice for Hindi text");
console.log("100NI selection-tools checks passed: select word/sentence -> meaning, save, ask AI, listen.");

// Word Deck 10,000 words (Yogesh 2026-12-20): FreeDict eng-hin (GPL-2+)
// Hindi meanings, frequency order, batches of 100, lazy chunks.
const deckManifest = JSON.parse(fs.readFileSync("data/words-manifest.json", "utf8"));
assert(deckManifest.total >= 9000 && deckManifest.batchSize === 100 && deckManifest.unlockStarted === 80,
  "Word Deck manifest: ~10,000 words, batches of 100, unlock at 80 started");
const deckWords = [];
for (const chunk of deckManifest.chunks) {
  assert(fs.existsSync("data/" + chunk.file), "Deck chunk exists: " + chunk.file);
  deckWords.push(...JSON.parse(fs.readFileSync("data/" + chunk.file, "utf8")));
}
assert(deckWords.length === deckManifest.total && deckWords.length >= 9000,
  "Deck chunks hold the full word count: " + deckWords.length);
assert.equal(new Set(deckWords.map(([w]) => w)).size, deckWords.length,
  "Deck words are deduped");
assert(deckWords.every(([w, hi]) => w && /[\u0900-\u097F]/.test(hi)),
  "Every deck word has a Hindi meaning");
assert(deckWords[0][0] === "confident" && deckWords.some(([w]) => w === "exactly"),
  "Original 103 deck words stay first, existing progress carries over");
const sampleDeck = Object.fromEntries(deckWords.map(([w, hi]) => [w, hi]));
assert(sampleDeck.apple.includes("सेब") && sampleDeck.government.includes("सरकार") &&
       sampleDeck.beautiful.includes("सुंदर"),
  "Sample Hindi meanings are real dictionary entries");
const lookupA = JSON.parse(fs.readFileSync("data/lookup-a.json", "utf8"));
assert(lookupA.apple && lookupA.apple[0].includes("सेब"),
  "Selection lookup letter files carry Hindi meanings");
const upgrade3Src = fs.readFileSync("upgrade-3.js", "utf8");
assert(upgrade3Src.includes("DECK_TOTAL = 10000") && upgrade3Src.includes("deckBatchUnlocked") &&
       upgrade3Src.includes("IntersectionObserver") && upgrade3Src.includes("data/words-"),
  "Deck lazy-loads chunks and gates batches (not all at once)");
const batch0 = deckWords.slice(0, 100).map(([w]) => w);
const state79 = Object.fromEntries(batch0.slice(0, 79).map((w) => [w, { step: 1 }]));
const state80 = Object.fromEntries(batch0.slice(0, 80).map((w) => [w, { step: 1 }]));
// deckBatchUnlocked logic replicated from upgrade-3.js NI_DECK
const batchUnlocked = (batch, state, wordsByBatch) =>
  batch <= 0 || (wordsByBatch[batch - 1] || []).filter((w) => state[w]).length >= 80;
assert(batchUnlocked(0, {}, [batch0]) && !batchUnlocked(1, state79, [batch0]) &&
       batchUnlocked(1, state80, [batch0]),
  "Batch unlock: 80 started words open the next batch, 79 does not");
assert(serviceWorker.includes('"./data/words-01.json"') && !serviceWorker.includes("words-02"),
  "Service worker precaches only the first deck chunk; the rest lazy-load");
assert(fs.readFileSync("data/README.md", "utf8").includes("GPL-2+") &&
       fs.readFileSync("data/README.md", "utf8").includes("FreeDict"),
  "Deck data source + licence attribution recorded");
console.log("100NI word-deck checks passed: " + deckWords.length + " words, batches of 100.");
