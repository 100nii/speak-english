const $ = (selector) => document.querySelector(selector);

const practiceText = $("#practiceText");
const speechStatus = $("#speechStatus");
const speakButton = $("#speakButton");
const recordButton = $("#recordButton");

function speak(text) {
  if (!("speechSynthesis" in window)) {
    speechStatus.textContent = "Speech playback is not supported in this browser. Try a recent version of Chrome.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  // Prefer a natural English voice when the browser offers one. Voice names and
  // availability vary by device; the lower pitch gives the voice a fuller tone.
  const voices = window.speechSynthesis.getVoices();
  const voiceSelect = $("#speechVoice");
  const selectedVoice = voiceSelect && voiceSelect.value
    ? voices.find((voice) => voice.name === voiceSelect.value)
    : null;
  const englishVoices = voices.filter((voice) => /^en(-|_)/i.test(voice.lang));
  const preferredVoice = selectedVoice
    || englishVoices.find((voice) => /female|samantha|ava|jenny|aria|zira|google us english/i.test(voice.name))
    || englishVoices.find((voice) => /^en-US/i.test(voice.lang))
    || englishVoices[0];
  if (preferredVoice) utterance.voice = preferredVoice;
  utterance.pitch = 0.82;
  const rateControl = $("#speechRate");
  utterance.rate = rateControl ? Number(rateControl.value) : 0.86;
  utterance.onstart = () => { speechStatus.textContent = "Listen carefully to the pronunciation…"; };
  utterance.onend = () => { speechStatus.textContent = "Your turn — try saying the sentence aloud."; };
  utterance.onerror = () => { speechStatus.textContent = "Could not play audio. Please try again."; };
  window.speechSynthesis.speak(utterance);
}

const voiceSelect = $("#speechVoice");
function populateSpeechVoices() {
  if (!voiceSelect || !("speechSynthesis" in window)) return;
  const voices = window.speechSynthesis.getVoices().filter((voice) => /^en(-|_)/i.test(voice.lang));
  const previous = voiceSelect.value;
  voiceSelect.innerHTML = "";
  if (!voices.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "System default";
    voiceSelect.append(option);
    return;
  }
  voices.forEach((voice) => {
    const option = document.createElement("option");
    option.value = voice.name;
    option.textContent = voice.name + " (" + voice.lang + ")";
    voiceSelect.append(option);
  });
  const saved = localStorage.getItem("100ni-speech-voice");
  const preferred = voices.find((voice) => voice.name === previous)
    || voices.find((voice) => voice.name === saved)
    || voices.find((voice) => /female|samantha|ava|jenny|aria|zira|google us english/i.test(voice.name))
    || voices.find((voice) => /^en-US/i.test(voice.lang))
    || voices[0];
  if (preferred) voiceSelect.value = preferred.name;
}
if ("speechSynthesis" in window) {
  populateSpeechVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", populateSpeechVoices);
}
if (voiceSelect) {
  voiceSelect.addEventListener("change", () => {
    localStorage.setItem("100ni-speech-voice", voiceSelect.value);
    speechStatus.textContent = "Voice selected. Tap Listen to hear it.";
  });
}

speakButton.addEventListener("click", () => {
  const text = practiceText.value.trim();
  if (!text) { speechStatus.textContent = "Enter a word or sentence first."; return; }
  speak(text);
});

document.querySelectorAll("[data-phrase]").forEach((button) => {
  button.addEventListener("click", () => {
    practiceText.value = button.dataset.phrase;
    speak(button.dataset.phrase);
  });
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;
if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.onstart = () => {
    listening = true;
    recordButton.textContent = "Listening… tap to stop";
    speechStatus.textContent = "Speak clearly in English. Listening now…";
  };
  recognition.onresult = (event) => {
    const target = practiceText.value.trim();
    const heard = event.results[0][0].transcript;
    $("#targetText").textContent = target || "No target sentence was entered.";
    $("#transcriptText").textContent = heard;
    $("#transcriptBox").hidden = false;

    // Compare recognised words with the practice sentence. This is a text
    // comparison only; browser speech recognition cannot reliably grade sounds,
    // accent, stress, or pronunciation quality.
    let feedback = $("#practiceFeedback");
    if (!feedback) {
      feedback = document.createElement("div");
      feedback.id = "practiceFeedback";
      feedback.className = "practice-feedback";
      $("#transcriptBox").append(feedback);
    }
    feedback.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = "YOUR PRACTICE FEEDBACK";
    feedback.append(heading);

    const cleanWords = (value) => value.toLowerCase().match(/[a-z]+(?:'[a-z]+)?|[0-9]+/g) || [];
    const expected = cleanWords(target);
    const actual = cleanWords(heard);
    const rows = Array(expected.length + 1).fill(null).map(() => Array(actual.length + 1).fill(0));
    for (let i = expected.length - 1; i >= 0; i--) {
      for (let j = actual.length - 1; j >= 0; j--) {
        rows[i][j] = expected[i] === actual[j]
          ? 1 + rows[i + 1][j + 1]
          : Math.max(rows[i + 1][j], rows[i][j + 1]);
      }
    }
    const matchedExpected = new Set(), matchedActual = new Set();
    let i = 0, j = 0;
    while (i < expected.length && j < actual.length) {
      if (expected[i] === actual[j]) { matchedExpected.add(i++); matchedActual.add(j++); }
      else if (rows[i + 1][j] >= rows[i][j + 1]) i++;
      else j++;
    }
    const missing = expected.filter((word, index) => !matchedExpected.has(index));
    const extra = actual.filter((word, index) => !matchedActual.has(index));
    const addLine = (label, words, emptyText) => {
      const line = document.createElement("p");
      const labelNode = document.createElement("span");
      labelNode.textContent = label + ": ";
      line.append(labelNode, document.createTextNode(words.length ? words.join(", ") : emptyText));
      feedback.append(line);
    };
    if (!expected.length) {
      addLine("Tip", [], "Enter a practice sentence first so we can compare your words.");
    } else if (!missing.length && !extra.length) {
      addLine("Word match", [], "Great — the recognised words match your practice sentence.");
    } else {
      addLine("Words to practise again", missing, missing.length ? "" : "None");
      if (extra.length) addLine("Other words recognised", extra, "");
      const tip = document.createElement("p");
      tip.textContent = "Try once more, a little slower, and say each word clearly.";
      feedback.append(tip);
    }
    const note = document.createElement("small");
    note.textContent = "This checks the words the browser recognised, not the exact quality of your pronunciation. A microphone transcript can be wrong even when you said the word correctly.";
    feedback.append(note);
    speechStatus.textContent = "Practice complete. Review the word comparison below and try again if you want.";
  };
  recognition.onnomatch = () => { speechStatus.textContent = "We could not recognise those words. Try speaking a little more slowly."; };
  recognition.onerror = (event) => {
    const messages = {
      "not-allowed": "Microphone permission was blocked. Allow microphone access in your browser settings to practise.",
      "service-not-allowed": "Your browser blocked its speech service. Try another supported browser.",
      "no-speech": "We did not hear speech. Check your microphone and try again.",
      "audio-capture": "No microphone was found. Connect or enable a microphone, then try again.",
      "network": "Speech recognition needs a network connection in this browser. Check your connection and retry.",
      "aborted": "Speaking practice was stopped."
    };
    speechStatus.textContent = messages[event.error] || "Speech recognition stopped unexpectedly. Please try again.";
  };
  recognition.onend = () => {
    listening = false;
    recordButton.textContent = "Start speaking practice";
  };
} else {
  recordButton.title = "Speech recognition is not supported in this browser";
}
recordButton.addEventListener("click", () => {
  if (!recognition) {
    speechStatus.textContent = "Speaking practice is not supported in this browser. You can still listen to each sentence and repeat it aloud.";
    return;
  }
  if (listening) recognition.stop();
  else {
    try { $("#transcriptBox").hidden = true; recognition.start(); }
    catch { speechStatus.textContent = "Please wait a moment and try starting the microphone again."; }
  }
});

const scenarios = {
  work: [
    ["TUTOR", "Hi! How is your day going at work?", "नमस्ते! काम पर आपका दिन कैसा जा रहा है?"],
    ["YOU", "It’s going well, thank you. How about yours?", ""],
    ["TUTOR", "That sounds natural! You could also say, “Pretty good so far.”", "यह भी कह सकते हैं: अभी तक बहुत अच्छा।"]
  ],
  shop: [
    ["TUTOR", "Hello! Can I help you find anything today?", "नमस्ते! क्या मैं आपको कुछ ढूँढने में मदद कर सकता हूँ?"],
    ["YOU", "Yes, please. I’m looking for a blue shirt.", ""],
    ["TUTOR", "Great sentence. You can also ask, “Do you have this in a different size?”", "क्या यह किसी दूसरे साइज़ में है?"]
  ],
  daily: [
    ["TUTOR", "Hey! What did you do over the weekend?", "आपने सप्ताहांत में क्या किया?"],
    ["YOU", "I relaxed at home and spent time with my family.", ""],
    ["TUTOR", "Lovely. That is a clear and natural way to describe your weekend.", "बहुत अच्छा! आपने अपने सप्ताहांत के बारे में साफ़ और स्वाभाविक तरीके से बताया।"]
  ]
};
function renderScenario(key) {
  $("#chatMessages").innerHTML = "";
  scenarios[key].forEach(([speaker, english, hindi]) => {
    const item = document.createElement("div");
    item.className = "message " + (speaker === "YOU" ? "user-message" : "tutor-message");
    const label = document.createElement("span"); label.className = "message-speaker"; label.textContent = speaker;
    const p = document.createElement("p"); p.textContent = english;
    item.append(label, p);
    if (hindi) { const small = document.createElement("small"); small.textContent = hindi; item.append(small); }
    $("#chatMessages").append(item);
  });
}
document.querySelectorAll("[data-scenario]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-scenario]").forEach((b) => b.classList.toggle("selected", b === button));
    tutorHistory.length = 0;
    renderScenario(button.dataset.scenario);
  });
});
$("#tutorReset").addEventListener("click", () => {
  const selected = document.querySelector("[data-scenario].selected");
  const key = selected?.dataset.scenario || "work";
  tutorHistory.length = 0;
  renderScenario(key);
  $("#chatInput").value = "";
});

const tutorHistory = [];
const AI_API_URL = window.NI_CONFIG?.apiUrl || "";

async function callLearningAPI(action, input, extra = {}) {
  if (!AI_API_URL) throw new Error("The AI backend is not connected yet. The secure AI service URL must be configured first.");
  const response = await fetch(AI_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, input, ...extra }) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error([data.error, data.detail].filter(Boolean).join(" — ") || "The AI service could not complete this request.");
  return data.result;
}

function addChatMessage(speaker, text, className = "") {
  const item = document.createElement("div");
  item.className = "message " + (speaker === "YOU" ? "user-message" : "tutor-message") + (className ? " " + className : "");
  const label = document.createElement("span"); label.className = "message-speaker"; label.textContent = speaker;
  const p = document.createElement("p"); p.textContent = text;
  item.append(label, p); $("#chatMessages").append(item); $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  return item;
}

function addTutorDetail(parent, labelText, value, className = "") {
  if (!value) return;
  const label = document.createElement("small"); label.textContent = labelText;
  const text = document.createElement("p"); if (className) text.className = className; text.textContent = value;
  parent.append(label, text);
}

$("#chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#chatInput"), value = input.value.trim();
  if (!value) return;
  const sendButton = $("#chatForm button[type=submit]");
  const scenario = document.querySelector("[data-scenario].selected")?.dataset.scenario || "daily";
  sendButton.disabled = true; input.disabled = true; addChatMessage("YOU", value); input.value = "";
  const loading = addChatMessage("TUTOR", "Thinking about the most natural way to say that…", "ai-loading");
  try {
    const result = await callLearningAPI("tutor", value, { scenario, history: tutorHistory });
    loading.remove();
    const card = document.createElement("div"); card.className = "message tutor-message sentence-help";
    const label = document.createElement("span"); label.className = "message-speaker"; label.textContent = "YOUR ENGLISH COACH"; card.append(label);
    addTutorDetail(card, "A NATURAL WAY TO SAY IT", result.natural, "natural-sentence");
    addTutorDetail(card, "HINDI MEANING", result.hindi || "");
    addTutorDetail(card, "WHAT TO IMPROVE", result.explanation || "");
    addTutorDetail(card, "YOU CAN ALSO SAY", result.alternative || "");
    $("#chatMessages").append(card);
    if (result.reply) { const reply = addChatMessage("TUTOR", result.reply); if (result.replyHindi) { const hindi = document.createElement("small"); hindi.textContent = result.replyHindi; reply.append(hindi); } }
    if (result.followup) { const follow = addChatMessage("KEEP THE CONVERSATION GOING", result.followup, "guided-followup"); if (result.followupHindi) { const hindi = document.createElement("small"); hindi.textContent = result.followupHindi; follow.append(hindi); } }
    tutorHistory.push({ role: "user", content: value }, { role: "assistant", content: [result.natural, result.reply, result.followup].filter(Boolean).join(" ") });
    if (tutorHistory.length > 12) tutorHistory.splice(0, tutorHistory.length - 12);
    $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  } catch (error) { loading.querySelector("p").textContent = error.message; loading.classList.add("ai-error"); }
  finally { sendButton.disabled = false; input.disabled = false; input.focus(); }
});

const hindiInput = $("#hindiInput");
async function translateInput() {
  const value = hindiInput.value.trim();
  if (!value) { $("#englishOutput").textContent = "Your English translation will appear here."; $("#translationStatus").textContent = "Enter a sentence first."; return; }
  const button = $("#translateButton"); button.disabled = true; button.textContent = "Translating…";
  $("#englishOutput").textContent = "Understanding your sentence…"; $("#translationStatus").textContent = "Translating the full meaning…";
  try {
    const result = await callLearningAPI("translate", value);
    $("#englishOutput").textContent = result.translation || "No translation was returned.";
    $("#translationStatus").textContent = [result.note, result.alternative ? "You can also say: " + result.alternative : ""].filter(Boolean).join(" ");
  } catch (error) { $("#englishOutput").textContent = "Translation service is not connected."; $("#translationStatus").textContent = error.message; }
  finally { button.disabled = false; button.textContent = "Translate sentence"; }
}
$("#translateButton").addEventListener("click", translateInput);
document.querySelectorAll("[data-hindi]").forEach((button) => { button.addEventListener("click", () => { hindiInput.value = button.dataset.hindi; translateInput(); }); });
// Keep the navigation highlight in sync with the section currently in view.
const navLinks = [...document.querySelectorAll(".main-nav a")];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) navLinks.forEach((link) => link.classList.toggle("active", link.hash === "#" + entry.target.id));
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  ["pronunciation", "tutor", "translation"].forEach((id) => observer.observe(document.getElementById(id)));
}
