const fs = require("node:fs");
const assert = require("node:assert/strict");

const html = fs.readFileSync("index.html", "utf8");
const css = fs.readFileSync("styles.css", "utf8");
const js = fs.readFileSync("app.js", "utf8");
const languageEngineSource = fs.readFileSync("language-engine.js", "utf8");
const readme = fs.readFileSync("README.md", "utf8");

new Function(js);
new Function(languageEngineSource);

const sectionOrder = ["pronunciation", "tutor", "translation"];
const positions = sectionOrder.map((id) => html.indexOf(`id="${id}"`));
assert(positions.every((position) => position >= 0), "All three learning sections must exist");
assert(positions[0] < positions[1] && positions[1] < positions[2], "Sections must remain in the approved order");

assert.equal((html.match(/class="brand"/g) || []).length, 1, "The 100NI wordmark must appear once in the header");
assert(html.includes("id=\"speechRate\""), "Pronunciation speed control must exist");
assert.equal((html.match(/data-phrase=/g) || []).length, 6, "Six quick pronunciation phrases must be available");
assert(js.includes('Number(rateControl.value)'), "Speech playback must use the selected speed");
assert(js.includes("function normalizeHindi"), "Hindi phrase normalization must remain available");
assert(html.includes("language-engine.js"), "The shared language engine must load before the app");
assert(js.includes("This demo does not assign an accuracy score"), "Pronunciation must not claim an accuracy score");
assert(js.includes("not-allowed"), "Microphone permission guidance must remain available");
assert(js.includes("function buildSentenceHelp"), "Tutor must generate sentence-focused help");
assert(js.includes("A NATURAL WAY TO SAY IT"), "Tutor must show a natural version of the user sentence");
assert(js.includes("WHAT COULD BE IMPROVED"), "Tutor must include a short explanation");
assert(languageEngineSource.includes("const romanPhrases = new Map"), "Hinglish phrase matching must exist");
assert(html.includes("M ghar ja rha hu"), "Hinglish examples must be visible");
assert(css.includes("grid-template-columns:repeat(3,minmax(0,1fr))"), "Mobile navigation must show three clear tabs");
assert(js.includes("YOU CAN ALSO SAY"), "Tutor must offer an alternative everyday expression");
assert(js.includes("KEEP THE CONVERSATION GOING"), "Tutor must offer a scenario-aware follow-up question");
assert(languageEngineSource.includes("I'll try saying this next time."), "Tutor must handle the tested everyday sentence directly");
assert(!js.includes("PRACTICE TIP"), "Tutor must not fall back to generic grammar tips");
assert(js.includes("No sample match found yet"), "Translation must clearly handle unsupported free text");
assert(css.includes("@media(max-width:600px)"), "Mobile layout breakpoint must remain");
assert(css.includes("@media(max-width:800px)"), "Tablet layout breakpoint must remain");
assert(readme.includes("not connected AI services"), "Demo limitations must remain documented");


const vm = require("node:vm");
const engineSource = languageEngineSource;
const engineWindow = {};
vm.runInNewContext(engineSource, { window: engineWindow });
const language = engineWindow.LanguageEngine;

assert.equal(language.buildSentenceHelp("I try to say this next time").natural, "I'll try saying this next time.");
assert.equal(language.buildSentenceHelp("I am agree").natural, "I agree.");
assert.equal(language.buildSentenceHelp("I am not understand").natural, "I don't understand.");
assert.equal(language.buildSentenceHelp("I didn't went").natural, "I didn't go.");
assert.equal(language.buildSentenceHelp("I have 23 years").natural, "I'm 23 years old.");
assert.equal(language.buildSentenceHelp("I am work in Canada").natural, "I work in Canada.");
assert.equal(language.buildSentenceHelp("Main ghar ja rahi hu").natural, "I'm going home.");
assert.equal(language.translateHinglish("Mujhe pyaas lagi hai").text, "I'm thirsty.");
assert.equal(language.translateHinglish("Main thak gaya hu").text, "I'm tired.");
assert.equal(language.translateHinglish("Kal main aaunga").text, "I'll come tomorrow.");
assert.equal(language.translateHinglish("Kripya dheere boliye").text, "Please speak slowly.");

assert.equal(language.buildSentenceHelp("Agli bar aise Iikhne ki koshish karunga").natural, "I'll try writing it this way next time.");
assert.equal(language.buildSentenceHelp("M ghar ja rha hu").natural, "I'm going home.");
assert.equal(language.translateHinglish("M ghar ja rha hu").text, "I'm going home.");
assert.match(language.buildSentenceHelp("I try to say this next time").explanation, /future action/i);
assert.equal(language.buildSentenceHelp("Ok got it next time I try say this").natural, "Okay, got it! I'll try saying this next time.");
assert.equal(language.buildSentenceHelp("Agli bar aise Iikhne ki koshish karunga").natural, "I'll try writing it this way next time.");
assert.equal(language.buildSentenceHelp("Agli bar aise likhne ki koshish karunga").natural, "I'll try writing it this way next time.");
assert.equal(language.translateHinglish("M ghar ja rha hu").text, "I'm going home.");
assert.equal(language.translateHinglish("M ghar ja raha hu").text, "I'm going home.");
assert.equal(language.translateHinglish("Tum kaha ho").text, "Where are you?");
assert.equal(language.translateHinglish("Mujhe bhook lagi hai").text, "I'm hungry.");
assert.equal(language.translateHinglish("Kal milte hain").text, "See you tomorrow.");
assert.equal(language.translateHinglish("Aap kaise ho").text, "How are you?");
assert.equal(language.translateHinglish("M office ja raha hu").text, "I'm going to the office.");
assert.equal(language.translateHinglish("Main baad me call karunga").text, "I'll call you later.");
assert.equal(language.translateHinglish("Mujhe help chahiye").text, "I need help.");
assert.equal(language.translateHinglish("Mujhe English seekhni hai").text, "I want to learn English.");
assert.equal(language.buildSentenceHelp("I am agree with you").natural, "I agree with you.");
assert.equal(language.buildSentenceHelp("I am not understand").natural, "I don't understand.");
assert.equal(language.buildSentenceHelp("I didn't went").natural, "I didn't go.");
assert.equal(language.buildSentenceHelp("I have 23 years").natural, "I'm 23 years old.");
assert.equal(language.buildSentenceHelp("I am work in Canada").natural, "I work in Canada.");
assert.equal(language.translateHinglish("Main ghar ja rahi hu").text, "I'm going home.");
assert.equal(language.translateHinglish("Main thak gaya hu").text, "I'm tired.");
assert.equal(language.translateHinglish("Mujhe samay chahiye").text, "I need some time.");
assert.equal(language.translateHinglish("Kripya dheere boliye").text, "Please speak slowly.");

assert.equal(language.translateHinglish("Mujhe samajh nahi aaya").text, "I didn't understand.");
assert.equal(language.translateHinglish("A completely unknown sentence").matched, false);
assert.equal(language.buildSentenceHelp("hello").natural, "hello");

assert.equal(language.buildSentenceHelp("Yes and my homework not complete i want to have time spend on it").natural, "Yes, and I haven't finished my homework yet. I want to spend some time on it.");
assert.equal(language.buildSentenceHelp("My homework is not complete").natural, "I haven't finished my homework yet.");
assert.equal(language.translateHinglish("Mujhe thodi madad chahiye").text, "I need a little help.");
assert.equal(language.translateHinglish("Mera homework pura nahi hua").text, "I haven't finished my homework.");


console.log("100NI checks passed: JavaScript syntax, section order, one wordmark, pronunciation speed and phrases, tutor/translation safeguards, responsive breakpoints, and README disclosures.");
