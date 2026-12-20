// Prevent the browser from restoring a stale mid-page scroll position on reload.
try {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
} catch {}
const $ = (selector) => document.querySelector(selector);

const practiceText = $("#practiceText");
const speechStatus = $("#speechStatus");
const speakButton = $("#speakButton");
const recordButton = $("#recordButton");
let activeOfflineAudio = null;

// Voice priority (2026-12-20, Yogesh: pre-recorded clips sounded blurry/
// robotic): device speechSynthesis FIRST with the best natural voice the
// phone offers; the offline pre-recorded clip is only a fallback when TTS
// is unavailable or fails. Transcripts always remain visible.
function pickBestVoice(voices, langPattern, langOrder) {
  const matching = (voices || []).filter((voice) => langPattern.test(voice.lang || ""));
  if (!matching.length) return null;
  const score = (voice) => {
    const name = String(voice.name || "");
    let points = 0;
    if (/natural|neural|premium|enhanced/i.test(name)) points += 50;
    if (/google/i.test(name)) points += 40;
    if (/microsoft/i.test(name)) points += 35;
    if (/samantha|aria|jenny|guy|zira|david|heera|ravi|kalpana|hemant/i.test(name)) points += 20;
    if (voice.localService === false) points += 10;
    const langIndex = langOrder.findIndex((lang) => new RegExp("^" + lang, "i").test(voice.lang || ""));
    if (langIndex >= 0) points += (langOrder.length - langIndex) * 5;
    return points;
  };
  return [...matching].sort((a, b) => score(b) - score(a))[0];
}
window.NI_PICK_BEST_VOICE = pickBestVoice;

function speak(text, statusTarget = speechStatus, rateOverride = null, skipOfflineAudio = false) {
  const status = statusTarget || speechStatus;
  const transcript = String(text || "").trim();
  if (!transcript) { if (status) status.textContent = "No text to read."; return; }
  if (status) status.textContent = "Loading audio… English transcript: " + transcript;
  if (activeOfflineAudio) {
    activeOfflineAudio.pause();
    activeOfflineAudio = null;
  }
  const speechApi = window.speechSynthesis;
  if (typeof speechApi?.cancel === "function") speechApi.cancel();

  const playOfflineClip = () => {
    if (skipOfflineAudio) return false;
    const offlineUrl = window.OfflineAudioLibrary?.find(transcript);
    if (!offlineUrl || typeof Audio === "undefined") return false;
    const player = new Audio();
    player.preload = "auto";
    player.src = new URL(offlineUrl, document.baseURI).href;
    activeOfflineAudio = player;
    const clipFailed = () => {
      if (activeOfflineAudio !== player) return;
      activeOfflineAudio = null;
      player.pause();
      if (status) status.textContent = "Audio could not play. Read the English transcript: " + transcript;
    };
    player.addEventListener("playing", () => {
      if (activeOfflineAudio === player && status) status.textContent = "Playing offline English audio…";
    }, { once: true });
    player.addEventListener("ended", () => {
      if (activeOfflineAudio === player) activeOfflineAudio = null;
      if (status) status.textContent = "Finished. Your turn — repeat the sentence aloud.";
    }, { once: true });
    player.addEventListener("error", clipFailed, { once: true });
    try {
      const playback = player.play();
      if (playback && typeof playback.catch === "function") playback.catch(clipFailed);
    } catch { clipFailed(); }
    return true;
  };

  if (typeof speechApi?.speak !== "function" || typeof SpeechSynthesisUtterance === "undefined") {
    if (!playOfflineClip() && status) {
      status.textContent = "Audio is unavailable here. Read the English transcript: " + transcript;
    }
    return;
  }
  const playWithDeviceVoice = () => {
    const utterance = new SpeechSynthesisUtterance(transcript);
    utterance.lang = "en-IN";
    const availableVoices = typeof speechApi.getVoices === "function" ? speechApi.getVoices() : [];
    const preferredVoice = pickBestVoice(availableVoices, /^en(-|_)/i, ["en-IN", "en-GB", "en-US", "en-AU"]);
    if (preferredVoice) { utterance.voice = preferredVoice; utterance.lang = preferredVoice.lang; }
    utterance.pitch = 1;
    const rateControl = $("#speechRate");
    utterance.rate = rateOverride !== null ? Number(rateOverride) : (rateControl ? Number(rateControl.value) : 0.9);
    let started = false;
    utterance.onstart = () => { started = true; if (status) status.textContent = "Playing audio…"; };
    utterance.onend = () => { if (status) status.textContent = "Finished. Your turn — repeat the sentence aloud."; };
    utterance.onerror = () => {
      if (!playOfflineClip() && status) {
        status.textContent = "Audio could not play. Read the English transcript: " + transcript;
      }
    };
    speechApi.speak(utterance);
    // Some browsers silently drop the first utterance while voices load:
    // fall back to the offline clip, else show the transcript honestly.
    window.setTimeout(() => {
      if (!started && status && status.textContent.startsWith("Loading audio")
          && !speechApi.speaking && !speechApi.pending) {
        if (!playOfflineClip()) {
          status.textContent = "Audio could not start here. Read the English transcript: " + transcript;
        }
      }
    }, 2500);
  };
  const voicesNow = typeof speechApi.getVoices === "function" ? speechApi.getVoices() : [];
  if (!voicesNow.length && typeof speechApi.addEventListener === "function") {
    let started = false;
    const startOnce = () => { if (!started) { started = true; playWithDeviceVoice(); } };
    speechApi.addEventListener("voiceschanged", startOnce, { once: true });
    window.setTimeout(startOnce, 800);
  } else {
    playWithDeviceVoice();
  }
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
  ],
  interview: [
    ["TUTOR", "Thanks for coming in. Could you tell me a little about yourself?", "आने के लिए धन्यवाद। क्या आप अपने बारे में कुछ बता सकते हैं?"],
    ["YOU", "I am a reliable person and I enjoy learning new skills.", ""],
    ["TUTOR", "Good start. You can make it stronger by adding one example from your experience.", "अच्छी शुरुआत। अपने अनुभव का एक उदाहरण जोड़कर इसे और प्रभावी बना सकते हैं।"]
  ],
  phone: [
    ["TUTOR", "Good afternoon. How may I help you?", "नमस्कार। मैं आपकी कैसे मदद कर सकता हूँ?"],
    ["YOU", "I’m calling to ask about your opening hours.", ""],
    ["TUTOR", "That is polite and clear. You could also ask, “What time do you close today?”", "आप पूछ सकते हैं: आज आप कितने बजे बंद करते हैं?"]
  ],
  appointment: [
    ["TUTOR", "Hello. I’d like to book an appointment, please.", "नमस्ते। मैं एक अपॉइंटमेंट बुक करना चाहता/चाहती हूँ।"],
    ["YOU", "Would you have anything available on Friday afternoon?", ""],
    ["TUTOR", "Excellent. Remember to confirm the date and time before you finish the call.", "कॉल खत्म करने से पहले तारीख और समय की पुष्टि ज़रूर करें।"]
  ],
  travel: [
    ["TUTOR", "Excuse me. Are you looking for the train station?", "माफ़ कीजिए। क्या आप ट्रेन स्टेशन ढूँढ रहे हैं?"],
    ["YOU", "Yes, please. Could you tell me how to get there?", ""],
    ["TUTOR", "Of course. Go straight and turn left at the next street.", "सीधे जाइए और अगली सड़क पर बाएँ मुड़िए।"]
  ],
  meeting: [
    ["TUTOR", "Hi, I don’t think we’ve met. I’m Aisha. What’s your name?", "नमस्ते, शायद हमारी पहले मुलाकात नहीं हुई। मैं आयशा हूँ। आपका नाम क्या है?"],
    ["YOU", "Nice to meet you. My name is Rahul.", ""],
    ["TUTOR", "Nice to meet you too. What brings you here today?", "आपसे मिलकर अच्छा लगा। आज आप यहाँ किस काम से आए हैं?"]
  ]
};
function renderScenario(key) {
  $("#chatMessages").innerHTML = "";
  if(tutorHistory.length){tutorHistory.forEach(item=>addChatMessage(item.role==="user"?"YOU":"TUTOR",item.content));return;}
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
    localStorage.removeItem("100ni-tutor-history");
    activeLessonContext = "";
    renderScenario(button.dataset.scenario);
  });
});
$("#tutorReset").addEventListener("click", () => {
  const selected = document.querySelector("[data-scenario].selected");
  const key = selected?.dataset.scenario || "work";
  tutorHistory.length = 0;
  localStorage.removeItem("100ni-tutor-history");
  activeLessonContext = "";
  renderScenario(key);
  $("#chatInput").value = "";
});

const tutorHistory = (()=>{try{const saved=JSON.parse(localStorage.getItem("100ni-tutor-history")||"[]");return Array.isArray(saved)?saved.slice(-12):[];}catch{return [];}})();
let activeLessonContext = "";
// Restore the saved conversation immediately instead of leaving the sample chat visible.
renderScenario("work");
const AI_API_URL = window.NI_CONFIG?.apiUrl || "";

// Abuse/cost guardrails on the client: identical questions are answered from
// a short-lived in-memory cache, double-taps share one in-flight request,
// and real AI sends are serialised with a small cooldown so rapid tapping
// cannot burn the owner's free AI quota. Cache is memory-only (never saved
// to disk) and capped, so chat text is not stored by this layer.
const aiAnswerCache = new Map();   // key -> { at, result }
const aiInFlight = new Map();      // key -> Promise
let aiSendChain = Promise.resolve();
let aiLastSendAt = 0;
const AI_SEND_COOLDOWN_MS = 2500;
function aiCacheKey(action, input, extra) {
  return action + "\n" + JSON.stringify({ input: String(input).trim().toLowerCase(), ...extra });
}
async function callLearningAPI(action, input, extra = {}) {
  if (!AI_API_URL) throw new Error("The AI backend is not connected yet. The secure AI service URL must be configured first.");
  const key = aiCacheKey(action, input, extra);
  const cached = aiAnswerCache.get(key);
  if (cached && Date.now() - cached.at < 10 * 60 * 1000) return cached.result;
  if (aiInFlight.has(key)) return aiInFlight.get(key);
  const run = async () => {
    const waitMs = AI_SEND_COOLDOWN_MS - (Date.now() - aiLastSendAt);
    if (aiLastSendAt && waitMs > 0) await new Promise((resolve) => window.setTimeout(resolve, waitMs));
    aiLastSendAt = Date.now();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 25000) : null;
    let response;
    try {
      response = await fetch(AI_API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, input, ...extra }), signal: controller?.signal });
    } catch (error) {
      throw new Error(error?.name === "AbortError" ? "The AI tutor took too long to reply." : "Could not reach the AI tutor. Check your internet connection.");
    } finally { if (timer) window.clearTimeout(timer); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      // 429/timeout/provider-limit all land here; callers already fall back
      // to honest offline help instead of dead-ending the learner.
      throw new Error([data.error, data.detail].filter(Boolean).join(" — ") || "The AI service could not complete this request.");
    }
    aiAnswerCache.set(key, { at: Date.now(), result: data.result });
    if (aiAnswerCache.size > 50) aiAnswerCache.delete(aiAnswerCache.keys().next().value);
    return data.result;
  };
  const promise = aiSendChain.then(run, run);
  aiSendChain = promise.catch(() => {});
  aiInFlight.set(key, promise);
  try { return await promise; } finally { aiInFlight.delete(key); }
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

// One question -> ONE structured reply card (Yogesh 2026-12-20: the
// structured method was good, just fewer blocks). The follow-up question
// lives inside that same card — no extra stacked reply blocks.
function appendFollowupQuestion(card, text) {
  if (!text) return;
  const question = String(text).split(/\r?\n+/).map(item => item.replace(/^\s*(?:[-•]|\d+[.)])\s*/, "").trim()).filter(Boolean)[0];
  if (!question) return;
  const label = document.createElement("small"); label.textContent = "KEEP THE CONVERSATION GOING";
  const ask = document.createElement("button");
  ask.type = "button";
  ask.className = "followup-question-button";
  ask.textContent = question;
  ask.addEventListener("click", () => {
    const input = $("#chatInput");
    input.value = question;
    $("#chatForm").requestSubmit();
  });
  card.append(label, ask);
}

$("#chatForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = $("#chatInput"), value = input.value.trim();
  if (!value) return;
  const sendButton = $("#chatForm button[type=submit]");
  const scenario = document.querySelector("[data-scenario].selected")?.dataset.scenario || "daily";
  sendButton.disabled = true; input.disabled = true; addChatMessage("YOU", value); input.value = "";
  const loading = addChatMessage("TUTOR", "Your tutor is thinking… usually 8–20 seconds. Offline help is ready if the AI is busy.", "ai-loading");
  let result, usedOfflineHelp = false;
  try {
    result = await callLearningAPI("tutor", value, { scenario, history: tutorHistory, lessonContext: activeLessonContext });
  } catch (apiError) {
    const offline = window.LanguageEngine?.buildSentenceHelp?.(value);
    if (!offline) { loading.querySelector("p").textContent = apiError.message + " Please try again in a little while."; loading.classList.add("ai-error"); sendButton.disabled = false; input.disabled = false; return; }
    usedOfflineHelp = true;
    result = { natural: offline.natural, hindi: offline.hindi, explanation: offline.explanation, alternative: offline.alternative,
      reply: offline.source === "unknown" ? "The AI tutor is busy right now — try a shorter sentence and I will help offline." : "This is offline help while the AI tutor is busy. Please try again in a little while.",
      replyHindi: "", followup: "" };
  }
  try {
    loading.remove();
    const card = document.createElement("div"); card.className = "message tutor-message sentence-help";
    const label = document.createElement("span"); label.className = "message-speaker"; label.textContent = "YOUR ENGLISH COACH"; card.append(label);
    addTutorDetail(card, "A NATURAL WAY TO SAY IT", result.natural, "natural-sentence");
    addTutorDetail(card, "HINDI MEANING", result.hindi || "", "hindi-meaning-line");
    addTutorDetail(card, "WHAT TO IMPROVE", window.NI_ENGLISH_EXPLANATION ? window.NI_ENGLISH_EXPLANATION(result.explanation || "") : (result.explanation || ""));
    if (usedOfflineHelp) addTutorDetail(card, "NOTE", "Offline help — please try the AI tutor again in a little while.");
    const saveMistake=document.createElement("button");saveMistake.type="button";saveMistake.className="text-action save-mistake";saveMistake.textContent="＋ Save correction";saveMistake.addEventListener("click",()=>{const record={original:value,natural:result.natural||value,hindi:result.hindi||"",explanation:result.explanation||""};if(!savedMistakes.some(item=>item.original===record.original&&item.natural===record.natural)){savedMistakes.unshift(record);localStorage.setItem("100ni-mistakes",JSON.stringify(savedMistakes));renderMistakes();recordLearningActivity("practice", "Saved a speaking correction");saveMistake.textContent="✓ Saved to Mistake Notebook";saveMistake.disabled=true;}});card.append(saveMistake);
    appendFollowupQuestion(card, result.followup);
    $("#chatMessages").append(card);
    tutorHistory.push({ role: "user", content: value }, { role: "assistant", content: [result.natural, result.reply, result.followup].filter(Boolean).join(" ") });
    if (tutorHistory.length > 12) tutorHistory.splice(0, tutorHistory.length - 12);
    try { localStorage.setItem("100ni-tutor-history", JSON.stringify(tutorHistory)); } catch {}
    $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  } catch (error) { loading.querySelector("p").textContent = error.message; loading.classList.add("ai-error"); }
  finally { sendButton.disabled = false; input.disabled = false; input.focus({ preventScroll: true }); }
});

/* Full-screen English practice chat (Yogesh 2026-12-20: "badi screen pe
   chahiye, bada tab iska"). The same chat panel moves to <body> as a
   full-screen view; closing puts it back in its exact place and restores
   scroll, so the learner returns to where they were. */
const chatPanel = document.querySelector(".chat-panel");
const chatPanelHome = document.createElement("span");
chatPanelHome.id = "chatPanelHome"; chatPanelHome.hidden = true;
if (chatPanel) chatPanel.before(chatPanelHome);
let chatSavedScrollY = 0;
function openChatFullscreen() {
  if (!chatPanel || chatPanel.classList.contains("chat-fullscreen")) return;
  chatSavedScrollY = window.scrollY;
  document.body.append(chatPanel);
  chatPanel.classList.add("chat-fullscreen");
  document.body.classList.add("chat-open");
  try { history.pushState({ niChat: 1 }, ""); } catch {}
  const messages = $("#chatMessages");
  if (messages) messages.scrollTop = messages.scrollHeight;
  setTimeout(() => $("#chatInput")?.focus({ preventScroll: true }), 60);
}
function closeChatFullscreen() {
  if (!chatPanel || !chatPanel.classList.contains("chat-fullscreen")) return;
  chatPanel.classList.remove("chat-fullscreen");
  document.body.classList.remove("chat-open");
  chatPanelHome.after(chatPanel);
  window.scrollTo({ top: chatSavedScrollY, behavior: "auto" });
}
window.NI_OPEN_CHAT = openChatFullscreen;
window.NI_CLOSE_CHAT = closeChatFullscreen;
$("#chatClose")?.addEventListener("click", () => {
  if (history.state && history.state.niChat) history.back();
  else closeChatFullscreen();
});
window.addEventListener("popstate", () => closeChatFullscreen());
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && chatPanel?.classList.contains("chat-fullscreen")) {
    if (history.state && history.state.niChat) history.back();
    else closeChatFullscreen();
  }
});
document.querySelector(".chat-header")?.addEventListener("click", (event) => {
  if (event.target.closest("#tutorReset, #chatClose")) return;
  openChatFullscreen();
});
$("#chatInput")?.addEventListener("focus", () => openChatFullscreen());

const TutorSpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let tutorRecognition = null;
$("#chatMic").addEventListener("click", () => {
  if (!TutorSpeechRecognition) {
    $("#chatMicStatus").textContent = "Voice input is not supported in this browser. Type your reply instead.";
    return;
  }
  if (tutorRecognition) { try { tutorRecognition.stop(); } catch {} }
  tutorRecognition = new TutorSpeechRecognition();
  tutorRecognition.lang = $("#chatSpeechLanguage").value;
  tutorRecognition.interimResults = false;
  tutorRecognition.maxAlternatives = 1;
  const mic = $("#chatMic");
  tutorRecognition.onstart = () => {
    mic.disabled = true;
    mic.textContent = "…";
    mic.setAttribute("aria-pressed", "true");
    $("#chatMicStatus").textContent = "Listening. Speak naturally; you can review the transcript before sending.";
  };
  tutorRecognition.onresult = event => {
    const transcript = event.results?.[0]?.[0]?.transcript || "";
    const input = $("#chatInput");
    input.value = [input.value.trim(), transcript].filter(Boolean).join(" ").slice(0, 240);
    $("#chatMicStatus").textContent = "Voice captured. Check the text, then tap Send when you are ready.";
    input.focus();
  };
  tutorRecognition.onerror = event => {
    const messages = {
      "not-allowed":"Microphone permission was blocked. Allow access in your browser settings.",
      "service-not-allowed":"Your browser blocked its speech service. Try another supported browser.",
      "no-speech":"No speech was detected. Check your microphone and try again.",
      "audio-capture":"No microphone was found. Enable a microphone and try again.",
      "network":"Voice transcription needs an internet connection in this browser."
    };
    $("#chatMicStatus").textContent = messages[event.error] || "Voice input could not start. You can type your reply instead.";
  };
  tutorRecognition.onend = () => {
    mic.disabled = false;
    mic.textContent = "🎙";
    mic.setAttribute("aria-pressed", "false");
  };
  try { tutorRecognition.start(); }
  catch { $("#chatMicStatus").textContent = "Please wait a moment, then try the microphone again."; }
});

const hindiInput = $("#hindiInput");
const translationStyleControl = $("#translationStyle");
const savedTranslationStyle = localStorage.getItem("100ni-translation-style");
if (savedTranslationStyle && [...translationStyleControl.options].some(option => option.value === savedTranslationStyle)) translationStyleControl.value = savedTranslationStyle;
translationStyleControl.addEventListener("change", () => localStorage.setItem("100ni-translation-style", translationStyleControl.value));
async function translateInput() {
  const value = hindiInput.value.trim();
  if (!value) { $("#englishOutput").textContent = "Your English translation will appear here."; $("#translationStatus").textContent = "Enter a sentence first."; return; }
  const button = $("#translateButton"); button.disabled = true; button.textContent = "Translating…";
  $("#englishOutput").textContent = "Understanding your sentence…"; $("#translationStatus").textContent = "Translating the full meaning… This can take up to 20 seconds.";
  try {
    const style = $("#translationStyle").value;
    const result = await callLearningAPI("translate", value, { style });
    $("#englishOutput").textContent = result.translation || "No translation was returned.";
    $("#translationStatus").textContent = [result.note, result.alternative ? "You can also say: " + result.alternative : ""].filter(Boolean).join(" ");
  } catch (error) {
    const offline = window.LanguageEngine?.translateHinglish?.(value);
    const helped = window.LanguageEngine?.buildSentenceHelp?.(value);
    if (offline?.matched) { $("#englishOutput").textContent = offline.text; $("#translationStatus").textContent = "Offline translation — AI busy hai, ye ready-made sahi sentence hai."; }
    else if (helped && helped.source !== "unknown") { $("#englishOutput").textContent = helped.natural; $("#translationStatus").textContent = "Offline help — " + helped.explanation; }
    else { $("#englishOutput").textContent = "Translation could not be completed right now."; $("#translationStatus").textContent = "The AI is busy or there is no internet. Try the examples below, or try again in a little while. (" + error.message + ")"; }
  }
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


// Four-tab app navigation with one reliable route for every section shortcut.
const appPages = [...document.querySelectorAll(".app-page")];
const tabButtons = [...document.querySelectorAll("[data-tab]")];
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function openAppPage(page, options = {}) {
  const targetPage = appPages.find((section) => section.dataset.page === page);
  if (!targetPage) return false;
  appPages.forEach((section) => {
    const active = section === targetPage;
    section.classList.toggle("active", active);
    section.setAttribute("aria-hidden", String(!active));
  });
  tabButtons.forEach((button) => {
    const active = button.dataset.tab === page;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  try { localStorage.setItem("100ni-last-tab", page); } catch {}
  if (options.scrollTop !== false) window.scrollTo({ top: 0, behavior: "auto" });
  return true;
}

function navigateToTarget(target) {
  if (!target) return false;
  const ownerPage = target.closest(".app-page");
  if (ownerPage && !ownerPage.classList.contains("active")) {
    if (!openAppPage(ownerPage.dataset.page, { scrollTop: false })) return false;
  }
  const scroll = () => {
    const top = target.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion() ? "auto" : "smooth" });
  };
  requestAnimationFrame(() => requestAnimationFrame(scroll));
  return true;
}


const sharePhraseText = "I agree. — मैं सहमत हूँ। | 100NI English practice";
document.querySelectorAll("[data-copy-phrase]").forEach((button) => button.addEventListener("click", async () => {
  const status = $("#phraseShareStatus");
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(sharePhraseText);
    else throw new Error("Clipboard unavailable");
    status.textContent = "Phrase copied. You can paste it into WhatsApp or Telegram.";
  } catch {
    status.textContent = "Copy is unavailable in this browser. Select the phrase above to copy it.";
  }
}));
document.querySelectorAll("[data-share-phrase]").forEach((button) => button.addEventListener("click", async () => {
  const status = $("#phraseShareStatus");
  try {
    if (navigator.share) {
      await navigator.share({ title: "100NI — Today's English phrase", text: sharePhraseText });
      status.textContent = "Share sheet opened.";
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(sharePhraseText);
      status.textContent = "Sharing is not available here, so the phrase was copied instead.";
    } else {
      status.textContent = "Sharing is not supported in this browser. You can copy the phrase manually.";
    }
  } catch (error) {
    if (error?.name !== "AbortError") status.textContent = "Could not open sharing. Please try copying the phrase.";
  }
}));

tabButtons.forEach((button) => button.addEventListener("click", () => openAppPage(button.dataset.tab)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => openAppPage(button.dataset.go)));
document.querySelectorAll("[data-home-tab]").forEach((button) => button.addEventListener("click", () => openAppPage(button.dataset.homeTab)));
document.querySelectorAll("[data-home-scroll]").forEach((button) => button.addEventListener("click", () => {
  const target = document.getElementById(button.dataset.homeScroll);
  openAppPage("home", { scrollTop: false });
  navigateToTarget(target);
}));
document.querySelectorAll("[data-jump]").forEach((button) => button.addEventListener("click", () => {
  if (button.dataset.jump === "tutor" && typeof window.NI_OPEN_CHAT === "function") { window.NI_OPEN_CHAT(); return; }
  navigateToTarget(document.getElementById(button.dataset.jump));
}));

// Internal links must switch to the owning tab before scrolling. This fixes
// homepage links such as "Start with pronunciation" and "Explore the tutor".
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  const id = decodeURIComponent(link.getAttribute("href").slice(1));
  const target = document.getElementById(id);
  if (!target || !target.closest(".app-page")) return;
  event.preventDefault();
  navigateToTarget(target);
});

const requestedTab = new URLSearchParams(window.location.search).get("tab");
// A normal reload always starts at Home. A deliberate shared ?tab= link may open a section.
if (requestedTab && appPages.some((page) => page.dataset.page === requestedTab)) openAppPage(requestedTab);
else openAppPage("home");


const lessonSets = {
  beginner: {
    course: "Everyday English Foundations",
    lessons: [
      { title:"Making simple sentences", intro:"English usually follows Subject + Verb + Object. Hindi often puts the verb at the end, so the order may feel different. Start by saying who does something, then the action, then the thing.", examples:[["मैं पानी पीता हूँ।","I drink water.","Subject: I · Verb: drink · Object: water"],["वह क्रिकेट खेलता है।","He plays cricket.","Subject: He · Verb: plays · Object: cricket"],["हम अंग्रेज़ी सीखते हैं।","We learn English.","Subject: We · Verb: learn · Object: English"], ["मैं खाना खाता हूँ।","I eat food.","Subject: I · Verb: eat · Object: food"], ["वे बस का इंतज़ार करते हैं।","They wait for the bus.","Subject: They · Verb: wait · Object: for the bus"]], question:"Choose the natural English sentence for “मैं चाय पीता हूँ।”", options:["I tea drink.","I drink tea.","Drink I tea."], answer:1, explain:"Correct! English normally uses Subject + Verb + Object: I + drink + tea." },
      { title:"Using am, is and are", intro:"Use am with I, is with he/she/it or one person, and are with you/we/they. These forms help describe people, feelings and places.", examples:[["मैं खुश हूँ।","I am happy.","I → am"],["वह घर पर है।","She is at home.","She → is"],["वे तैयार हैं।","They are ready.","They → are"], ["आप तैयार हैं।","You are ready.","You → are"], ["मेरा भाई डॉक्टर है।","My brother is a doctor.","My brother → is"]], question:"Complete: “They ___ busy today.”", options:["am","is","are"], answer:2, explain:"Correct! Use are with they." },
      { title:"Everyday questions", intro:"Many simple questions begin with what, where, when, why or how. For questions with am/is/are, place the helping verb before the person.", examples:[["आप कहाँ हैं?","Where are you?","Where + are + you"],["वह कौन है?","Who is he?","Who + is + he"],["आप कैसे हैं?","How are you?","How + are + you"], ["आप कब आएँगे?","When will you come?","When asks about time"], ["यह कहाँ है?","Where is it?","Where asks about place"]], question:"Choose the correct question: “तुम कहाँ हो?”", options:["Where you are?","Where are you?","Where is you?"], answer:1, explain:"Correct! Put are before you in this question." },
      {title:"Use a, an and the",intro:"Use a or an when you mention one thing for the first time. Use the when the listener knows which thing you mean. Choose an before a vowel sound.",examples:[["मेरे पास एक किताब है।","I have a book.","A book: one, not yet specified"],["वह एक सेब खाता है।","He eats an apple.","An before a vowel sound"],["किताब मेज़ पर है।","The book is on the table.","The book: a specific book"], ["मुझे एक छाता चाहिए।","I need an umbrella.","An before a vowel sound"], ["सूरज चमक रहा है।","The sun is shining.","The for something unique"]],question:"Choose the correct phrase: “___ umbrella”",options:["A umbrella","An umbrella","The umbrella always"],answer:1,explain:"Correct! Use an before the vowel sound in umbrella."},
      {title:"Talk about what you have",intro:"Use have with I, you, we and they. Use has with he, she and it. Use these forms for possessions, relationships and things that are available.",examples:[["मेरे पास एक कार है।","I have a car.","I → have"],["उसके पास दो बहनें हैं।","She has two sisters.","She → has"],["उनके पास समय है।","They have time.","They → have"], ["हमारे पास एक कुत्ता है।","We have a dog.","We → have"], ["उसके पास समय नहीं है।","He has no time.","He → has"]],question:"Complete: “My brother ___ a new phone.”",options:["have","has","having"],answer:1,explain:"Correct! My brother means he, so use has."},
      {title:"Use in, on and at",intro:"In, on and at are common prepositions of place and time. Use in for enclosed spaces or longer periods, on for surfaces and days, and at for exact places or times.",examples:[["मैं कनाडा में रहता हूँ।","I live in Canada.","In a country"],["किताब मेज़ पर है।","The book is on the table.","On a surface"],["मैं सात बजे आता हूँ।","I arrive at seven.","At an exact time"], ["वह कमरे में है।","She is in the room.","In an enclosed space"], ["बैठक सोमवार को है।","The meeting is on Monday.","On a day"]],question:"Choose the correct phrase: “My birthday is ___ Monday.”",options:["in Monday","on Monday","at Monday"],answer:1,explain:"Correct! Use on with days of the week."}
      ,{"title":"Talk about your family","intro":"Use possessive words such as my, your, his and her to show who something belongs to. Use 's after a person's name or a singular noun.","examples":[["यह मेरी बहन है।","This is my sister.","My shows the relationship"],["उसका नाम रोहन है।","His name is Rohan.","His for a male person"],["उसकी कार नई है।","Her car is new.","Her for a female person"],["यह हमारे माता-पिता का घर है।","This is our parents' house.","Our shows shared connection"],["यह राहुल की किताब है।","This is Rahul's book.","'s shows possession"]],"question":"Choose the correct sentence.","options":["She name is Priya.","Her name is Priya.","Hers name is Priya."],"answer":1,"explain":"Use her before the noun name: her name."},
      {"title":"Say what you can and cannot do","intro":"Use can + the base form of a verb for ability or permission. Use cannot or can't for something you are unable to do.","examples":[["मैं तैर सकता हूँ।","I can swim.","Can + base verb"],["वह गाड़ी नहीं चला सकती।","She can't drive.","Can't shows inability"],["क्या आप मेरी मदद कर सकते हैं?","Can you help me?","Can begins a question"],["हम अंग्रेज़ी समझ सकते हैं।","We can understand English.","Can does not change with the subject"],["मैं आज नहीं आ सकता।","I cannot come today.","Cannot is a little more formal"]],"question":"Complete: “He can ___ English.”","options":["speaks","speaking","speak"],"answer":2,"explain":"After can, use the base verb: speak."},
      {"title":"Talk about likes and dislikes","intro":"Use like, love, enjoy and prefer to talk about preferences. After enjoy, use a noun or an -ing verb. After like, both to + verb and -ing are common.","examples":[["मुझे चाय पसंद है।","I like tea.","Like + noun"],["उसे गाना पसंद है।","She enjoys singing.","Enjoy + verb-ing"],["मुझे चलना पसंद है।","I like walking.","Like + verb-ing"],["मैं कॉफी से ज़्यादा चाय पसंद करता हूँ।","I prefer tea to coffee.","Prefer A to B"],["उन्हें फिल्में देखना पसंद है।","They love watching movies.","Love + verb-ing"]],"question":"Choose the correct sentence.","options":["I enjoy to read.","I enjoy reading.","I enjoying read."],"answer":1,"explain":"Enjoy is followed by a noun or an -ing verb: enjoy reading."},
      {"title":"Describe places and things","intro":"Use adjectives to describe nouns. In English, adjectives usually come before the noun. Use is or are to describe something after the noun.","examples":[["यह एक बड़ा घर है।","This is a big house.","Adjective before noun"],["मेरे पास दो छोटी बिल्लियाँ हैं।","I have two small cats.","Small describes cats"],["मौसम बहुत अच्छा है।","The weather is very nice.","Very makes an adjective stronger"],["ये जूते आरामदायक हैं।","These shoes are comfortable.","These for plural things"],["वह एक दिलचस्प किताब है।","That is an interesting book.","Interesting describes book"]],"question":"Choose the natural word order.","options":["A car red","A red car","Red a car"],"answer":1,"explain":"In English, the adjective usually comes before the noun: a red car."}
    ]
  },
  basic: {
    course:"Everyday Conversations",
    lessons:[
      {title:"Talk about your daily routine",intro:"Use the simple present for habits and routines. Add -s or -es to the verb with he, she and it.",examples:[["मैं सुबह काम करता हूँ।","I work in the morning.","I work — no -s"],["वह बस से जाती है।","She goes by bus.","She goes — add -es"],["हम रात को पढ़ते हैं।","We study at night.","We study — no -s"], ["वह रोज़ जल्दी उठता है।","He wakes up early every day.","He → wakes"], ["मैं शाम को खाना बनाती हूँ।","I cook dinner in the evening.","I → cook"]],question:"Choose the correct sentence.",options:["He work every day.","He works every day.","He working every day."],answer:1,explain:"Correct! With he, use works in the simple present."},
      {title:"Make polite requests",intro:"Use could you, would you and can you to ask for help. Could you often sounds softer and more polite.",examples:[["क्या आप मेरी मदद कर सकते हैं?","Could you help me?","A polite request"],["कृपया धीरे बोलें।","Could you speak slowly, please?","A polite request"],["क्या आप इसे दोहरा सकते हैं?","Could you repeat that?","A polite request"], ["क्या आप दरवाज़ा बंद कर सकते हैं?","Could you close the door?","A polite request"], ["क्या आप मेरी बात सुनेंगे?","Would you listen to me?","A polite request"]],question:"Which sounds most polite?",options:["Give me that.","Could you pass me that, please?","Pass that now."],answer:1,explain:"Correct! Could you... please? is a polite request."},
      {title:"Talk about the past",intro:"Use the past form of a verb for finished actions. Regular verbs often add -ed; some common verbs change completely.",examples:[["मैंने काम किया।","I worked.","work → worked"],["वह घर गया।","He went home.","go → went"],["हमने फिल्म देखी।","We watched a movie.","watch → watched"], ["मैंने कल उसे देखा।","I saw him yesterday.","see → saw"], ["उसने फोन किया।","She called.","call → called"]],question:"Complete: “Yesterday, I ___ to the store.”",options:["go","went","going"],answer:1,explain:"Correct! Yesterday signals the past, and go becomes went."},
      {title:"Talk about what is happening now",intro:"Use am, is or are + verb-ing for an action happening now or around the present time. Do not use the -ing form alone.",examples:[["मैं खाना बना रहा हूँ।","I am cooking.","I am + cooking"],["वह पढ़ रही है।","She is studying.","She is + studying"],["वे खेल रहे हैं।","They are playing.","They are + playing"], ["बच्चे बाहर खेल रहे हैं।","The children are playing outside.","They are + playing"], ["मैं अभी काम कर रहा हूँ।","I'm working right now.","I am + working"]],question:"Complete: “We ___ waiting for the bus.”",options:["is","am","are"],answer:2,explain:"Correct! Use are with we."},
      {title:"Talk about future plans",intro:"Use going to for plans or intentions. Use will for quick decisions, promises and predictions. Both can talk about the future.",examples:[["मैं कल पढ़ने वाला हूँ।","I am going to study tomorrow.","A planned action"],["मैं आपकी मदद करूँगा।","I will help you.","A promise"],["बारिश होने वाली है।","It is going to rain.","A prediction based on signs"], ["हम अगले हफ्ते यात्रा करने वाले हैं।","We're going to travel next week.","A future plan"], ["मैं आपको बाद में संदेश भेजूँगा।","I'll message you later.","A future promise"]],question:"You decide to help someone right now. What can you say?",options:["I will help you.","I helped you yesterday.","I helping you."],answer:0,explain:"Correct! Will is natural for a decision or offer made now."},
      {title:"Talk about amounts",intro:"Use many with countable plural nouns and much with uncountable nouns. Use some in positive sentences and any in many questions and negative sentences.",examples:[["मेरे पास कई किताबें हैं।","I have many books.","Books can be counted"],["मेरे पास ज़्यादा समय नहीं है।","I don't have much time.","Time is uncountable"],["क्या आपके पास पानी है?","Do you have any water?","Any is common in questions"], ["मेरे पास कुछ पैसे हैं।","I have some money.","Some in a positive sentence"], ["क्या आपके पास कोई सवाल है?","Do you have any questions?","Any in a question"]],question:"Choose the natural sentence.",options:["How many water do you need?","How much water do you need?","How much bottles do you need?"],answer:1,explain:"Correct! Water is uncountable, so use how much."}
      ,{"title":"Compare people and things","intro":"Use comparative adjectives to compare two things. Short adjectives often take -er; longer adjectives often use more. Use than to introduce the second item.","examples":[["यह रास्ता छोटा है।","This road is shorter.","Short → shorter"],["मेरी कार तुम्हारी कार से तेज़ है।","My car is faster than yours.","Faster than"],["यह काम ज़्यादा मुश्किल है।","This task is more difficult.","More + long adjective"],["आज कल से बेहतर है।","Today is better than yesterday.","Good → better"],["यह सबसे आसान तरीका है।","This is the easiest way.","Easy → easiest"]],"question":"Complete: “This book is ___ than that one.”","options":["interesting","more interesting","most interesting"],"answer":1,"explain":"Use more interesting to compare two books."},
      {"title":"Explain how often you do things","intro":"Adverbs of frequency tell us how often something happens. Usually place always, usually, often, sometimes and never before the main verb, but after am/is/are.","examples":[["मैं हमेशा समय पर आता हूँ।","I always arrive on time.","Before the main verb"],["वह अक्सर बस लेती है।","She often takes the bus.","Often before takes"],["हम कभी देर नहीं करते।","We are never late.","After are"],["मैं कभी-कभी बाहर खाना खाता हूँ।","I sometimes eat out.","Sometimes before eat"],["वह आमतौर पर घर से काम करता है।","He usually works from home.","Usually before works"]],"question":"Choose the correct sentence.","options":["I go always by bus.","I always go by bus.","Always I by bus go."],"answer":1,"explain":"Place always before the main verb: I always go."},
      {"title":"Give directions and instructions","intro":"Use the imperative form to give directions or instructions. Start with the base verb. Add please to make instructions more polite.","examples":[["सीधे जाइए।","Go straight ahead.","Start with the base verb"],["बाएँ मुड़िए।","Turn left.","Turn is the instruction"],["दूसरी सड़क पर दाएँ मुड़ें।","Turn right at the second street.","At identifies the point"],["कृपया यहाँ इंतज़ार करें।","Please wait here.","Please softens the instruction"],["ट्रैफिक लाइट के पास रुकें।","Stop near the traffic lights.","Near shows location"]],"question":"Which is a polite direction?","options":["Wait here now!","Please wait here.","You waiting here."],"answer":1,"explain":"Please wait here is a clear, polite instruction."},
      {"title":"Use should for advice","intro":"Use should + base verb to give advice or say what is a good idea. Use shouldn't for advice against an action.","examples":[["तुम्हें आराम करना चाहिए।","You should rest.","Should + base verb"],["आपको पानी पीना चाहिए।","You should drink water.","Advice"],["हमें देर नहीं करनी चाहिए।","We shouldn't be late.","Shouldn't for negative advice"],["उसे डॉक्टर से बात करनी चाहिए।","She should talk to a doctor.","Should does not change with she"],["क्या मुझे उसे फोन करना चाहिए?","Should I call him?","Should begins the question"]],"question":"Complete: “You should ___ more English.”","options":["practise","practises","practising"],"answer":0,"explain":"After should, use the base verb: practise."}
    ]
  },
  intermediate: {
    course:"Clear & Confident English",
    lessons:[
      {title:"Connect ideas naturally",intro:"Use because, although, so and however to connect ideas and make your English flow.",examples:[["बारिश हो रही थी, इसलिए मैं घर पर रहा।","It was raining, so I stayed home.","so shows a result"],["मैं थका था, लेकिन मैंने काम पूरा किया।","Although I was tired, I finished the work.","although shows contrast"],["मैं जल्दी गया क्योंकि मुझे काम था।","I left early because I had work.","because gives a reason"], ["मैं जल्दी निकला क्योंकि ट्रैफिक था।","I left early because there was traffic.","Because gives a reason"], ["वह व्यस्त था, फिर भी उसने मदद की।","He was busy; however, he helped.","However shows contrast"]],question:"Choose the best connector: “I was tired, ___ I went to bed early.”",options:["so","although","because"],answer:0,explain:"Correct! So introduces the result."},
      {title:"Sound professional at work",intro:"Professional English is clear, respectful and specific. You can soften requests without making them confusing.",examples:[["मैं आपको अपडेट कर दूँगा।","I'll keep you updated.","A clear work update"],["क्या हम इस पर चर्चा कर सकते हैं?","Could we discuss this?","A polite suggestion"],["मुझे थोड़ा और समय चाहिए।","I need a little more time.","A direct, respectful request"], ["मैं इस पर काम कर रहा हूँ।","I'm working on this.","A clear work update"], ["मैं आपको दोपहर तक बता दूँगा।","I'll let you know by noon.","A polite commitment"]],question:"Choose a professional way to ask for clarification.",options:["What are you saying?","Could you clarify that point, please?","Say it again."],answer:1,explain:"Correct! This is respectful and specific."},
      {title:"Explain your opinion",intro:"Give your opinion, explain the reason and add an example. This makes your answer easier to follow.",examples:[["मेरे विचार से यह अच्छा विकल्प है।","I think this is a good option.","State your opinion"],["इसका कारण यह है कि यह समय बचाता है।","The reason is that it saves time.","Explain why"],["उदाहरण के लिए, हम जल्दी काम पूरा कर सकते हैं।","For example, we can finish the work sooner.","Give an example"], ["मुझे लगता है कि हमें योजना बदलनी चाहिए।","I think we should change the plan.","Give a clear opinion"], ["मेरी राय में, यह बेहतर है।","In my opinion, this is better.","Another way to state an opinion"]],question:"Which phrase introduces an example?",options:["For example,","On the other hand,","In conclusion,"],answer:0,explain:"Correct! Use “For example” to introduce an example."},
      {title:"Use the present perfect",intro:"Use have or has + the past participle to connect a past action to the present. It is common for experiences and actions that have a result now.",examples:[["मैंने अपना काम पूरा कर लिया है।","I have finished my work.","I have + finished"],["वह पहले कभी टोरंटो गई है।","She has been to Toronto before.","Experience"],["हम अभी तक शुरू नहीं हुए हैं।","We haven't started yet.","An action not completed until now"], ["मैंने यह फिल्म देखी है।","I have seen this movie.","An experience"], ["उसने अभी तक जवाब नहीं दिया है।","She hasn't replied yet.","Not completed until now"]],question:"Complete: “He ___ already eaten lunch.”",options:["have","has","is"],answer:1,explain:"Correct! Use has with he: he has eaten."},
      {title:"Use if to talk about possibilities",intro:"Use if to introduce a condition. The first conditional describes a real future possibility: if + present simple, will + base verb.",examples:[["अगर बारिश हुई, तो हम घर पर रहेंगे।","If it rains, we will stay home.","Present simple + will"],["अगर आप अभ्यास करेंगे, तो सुधार होगा।","If you practise, you will improve.","A likely result"],["अगर वह जल्दी आया, तो हम शुरू करेंगे।","If he arrives early, we will start.","No will after if in this pattern"], ["अगर आप जल्दी निकलेंगे, तो समय पर पहुँचेंगे।","If you leave early, you'll arrive on time.","A likely future result"], ["अगर मुझे मदद चाहिए होगी, तो मैं पूछूँगा।","If I need help, I'll ask.","If + present simple"]],question:"Choose the correct sentence.",options:["If I will have time, I call you.","If I have time, I will call you.","If I had time, I will called you."],answer:1,explain:"Correct! Use present simple after if, then will in the result."},
      {title:"Understand the passive voice",intro:"Use the passive when the action or result matters more than the person doing it. Form it with be + past participle. The tense is shown by the form of be.",examples:[["यह इमारत 1990 में बनाई गई थी।","This building was built in 1990.","Was + built: past passive"],["रिपोर्ट हर सोमवार भेजी जाती है।","The report is sent every Monday.","Is + sent: present passive"],["काम कल पूरा किया जाएगा।","The work will be completed tomorrow.","Will be + completed: future passive"], ["यह पुल 2010 में बनाया गया था।","This bridge was built in 2010.","Was + built"], ["कमरा हर दिन साफ़ किया जाता है।","The room is cleaned every day.","Is + cleaned"]],question:"Choose the correct passive sentence.",options:["The email sent yesterday.","The email was sent yesterday.","The email was send yesterday."],answer:1,explain:"Correct! Use was + past participle: was sent."}
      ,{"title":"Use reported speech","intro":"Reported speech tells someone what another person said. In many past reporting sentences, the tense moves one step back: am becomes was, will becomes would, and can becomes could.","examples":[["उसने कहा, 'मैं व्यस्त हूँ।'","She said that she was busy.","Am → was"],["उसने कहा, 'मैं आऊँगा।'","He said that he would come.","Will → would"],["उसने कहा, 'मैं मदद कर सकता हूँ।'","She said that she could help.","Can → could"],["उन्होंने कहा, 'हम तैयार हैं।'","They said that they were ready.","Are → were"],["उसने कहा, 'मुझे समय चाहिए।'","He said that he needed time.","Need → needed"]],"question":"Report this: “She said, 'I am tired.'”","options":["She said she is tired.","She said she was tired.","She said she tired."],"answer":1,"explain":"In this past reporting sentence, am usually changes to was."},
      {"title":"Use relative clauses","intro":"Relative clauses add information about a person or thing. Use who for people, which for things, and that for people or things in many defining clauses.","examples":[["वह आदमी मेरा शिक्षक है जो यहाँ रहता है।","The man who lives here is my teacher.","Who for a person"],["यह वह किताब है जो मैंने खरीदी।","This is the book that I bought.","That for a thing"],["मेरी कार, जो बाहर खड़ी है, नई है।","My car, which is parked outside, is new.","Which adds information"],["वह महिला जिसने मुझे फोन किया मेरी बॉस है।","The woman who called me is my boss.","Who for a person"],["यह वह जगह है जहाँ हम मिले थे।","This is the place where we met.","Where for a place"]],"question":"Choose the correct phrase: “The person ___ helped me was kind.”","options":["which","who","where"],"answer":1,"explain":"Use who for a person."},
      {"title":"Make sentences more concise","intro":"Clear English avoids unnecessary repetition. Replace repeated nouns with pronouns, remove extra words, and choose direct verbs while keeping the meaning.","examples":[["मेरी राय में, मुझे लगता है कि यह अच्छा है।","I think this is good.","Avoid repeating opinion phrases"],["उसने एक निर्णय लिया।","He decided.","A direct verb is shorter"],["इस कारण से, हम देर से पहुँचे।","Because of this, we arrived late.","Remove unnecessary wording"],["वह व्यक्ति जो मेरा पड़ोसी है, डॉक्टर है।","My neighbour is a doctor.","Remove an unnecessary relative clause"],["मैं आपको बाद में जवाब दूँगा।","I'll reply later.","Use a concise verb"]],"question":"Choose the clearest version.","options":["We made a decision to start.","We decided to start.","We did the making of a decision to start."],"answer":1,"explain":"We decided to start is direct and natural."},
      {"title":"Handle common workplace discussions","intro":"In meetings, signal agreement, polite disagreement and next steps clearly. Acknowledge the other person's point before giving a different view.","examples":[["मैं आपकी बात समझता हूँ।","I see your point.","Acknowledge an idea"],["मैं थोड़ा अलग सोचता हूँ।","I see it a little differently.","Polite disagreement"],["क्या हम अगले कदम तय कर सकते हैं?","Could we agree on the next steps?","Move toward action"],["मैं इस काम की ज़िम्मेदारी ले सकता हूँ।","I can take responsibility for this task.","Offer ownership"],["चलो इस पर बाद में बात करते हैं।","Let's discuss this later.","Suggest a follow-up"]],"question":"Which is the most diplomatic disagreement?","options":["You're wrong.","I see your point, but I have a different view.","That makes no sense."],"answer":1,"explain":"Acknowledge the other person's view, then explain your difference politely."}
    ]
  }
  ,
  intermediatePlus: {
    course: "Confident Conversations · Intermediate 2",
    lessons: [
      {title:"Explain a problem clearly",intro:"A clear explanation gives the situation, the problem and its effect. Use because to explain a reason and so to show a result.",examples:[["डिलीवरी देर से आई क्योंकि सड़क बंद थी।","The delivery arrived late because the road was closed.","Situation + reason"],["इस वजह से हमें मीटिंग आगे बढ़ानी पड़ी।","So we had to move the meeting.","So introduces a result"],["मशीन अचानक बंद हो गई।","The machine stopped working unexpectedly.","Describe what happened"],["मैंने तुरंत अपने सुपरवाइज़र को बता दिया।","I informed my supervisor straight away.","Explain the next action"],["मैंने समस्या और उसके कारण को साफ़-साफ़ बताया।","I explained the problem and its cause clearly.","Add a concise detail"]],question:"Choose the clearest explanation.",options:["The delivery late, road closed.","The delivery arrived late because the road was closed.","Because road, delivery not."],answer:1,explain:"A complete sentence with because clearly connects the event and its reason."},
      {title:"Give updates and manage expectations",intro:"Use present continuous for work in progress, present perfect for completed work with a current result, and a realistic time estimate for what comes next.",examples:[["मैं रिपोर्ट पर काम कर रहा हूँ।","I'm working on the report.","Present continuous: action in progress"],["मैंने पहला हिस्सा पूरा कर लिया है।","I've finished the first section.","Present perfect: completed with a current result"],["बाकी काम में लगभग एक घंटा लगेगा।","The remaining work should take about an hour.","Give a realistic estimate"],["मैं दोपहर तक आपको अपडेट कर दूँगा।","I'll update you by lunchtime.","Promise a clear next update"],["अगर कोई देरी हुई तो मैं आपको पहले बता दूँगा।","I'll let you know in advance if there is a delay.","Set expectations"]],question:"Which sentence gives a clear progress update?",options:["I doing report.","I've finished the first section, and I'll send it shortly.","I finish maybe."],answer:1,explain:"It states what is complete and what will happen next."},
      {title:"Make polite requests and follow-ups",intro:"Using “Could you” and “Would you mind” makes requests sound more considerate. Add a short reason when it helps the listener understand why you are asking.",examples:[["क्या आप फ़ाइल दोबारा भेज सकते हैं?","Could you send the file again?","Could you + base verb"],["क्या आप इसे आज देख पाएँगे?","Would you be able to review this today?","A polite question about availability"],["मुझे इसे मीटिंग से पहले चाहिए।","I need it before the meeting.","Give a brief reason"],["जब समय मिले तो मुझे बता दीजिए।","Please let me know when you have a moment.","A gentle follow-up"],["आपकी मदद के लिए धन्यवाद।","Thank you for your help.","Close politely"]],question:"Choose the most polite request.",options:["Send me this now.","Could you please send me the updated file?","You must send file."],answer:1,explain:"Could you please is a polite and natural request."},
      {title:"Talk about past experiences",intro:"Use the simple past for a finished event at a known time. Use the present perfect when the experience matters now and the exact time is not the focus.",examples:[["मैं पिछले साल टोरंटो गया था।","I went to Toronto last year.","Simple past with a finished time"],["मैं पहले कभी वैंकूवर नहीं गया हूँ।","I've never been to Vancouver.","Present perfect for life experience"],["क्या आपने यह ऐप पहले इस्तेमाल किया है?","Have you used this app before?","Ask about experience"],["मैंने यह तरीका दो बार आज़माया है।","I've tried this method twice.","Experience up to now"],["मैंने इस तरह की समस्या पहले भी देखी है।","I've seen this kind of problem before.","Connect experience to now"]],question:"Choose the correct sentence with 'last week'.",options:["I've visited her last week.","I visited her last week.","I have visit her last week."],answer:1,explain:"Use the simple past with a finished time such as last week."},
      {title:"Compare options and explain a choice",intro:"Use comparative forms to compare two options. Support your choice with a reason rather than only saying one is better.",examples:[["यह विकल्प पहले वाले से सस्ता है।","This option is cheaper than the first one.","Comparative adjective + than"],["दूसरा रास्ता ज़्यादा तेज़ है।","The second route is faster.","Short comparative adjective"],["यह योजना ज़्यादा व्यावहारिक लगती है।","This plan seems more practical.","More + longer adjective"],["मैं पहला विकल्प चुनूँगा क्योंकि यह आसान है।","I'd choose the first option because it's simpler.","State a choice and reason"],["दोनों विकल्प ठीक हैं, लेकिन पहला अधिक किफ़ायती है।","Both options are fine, but the first is more affordable.","Compare value"]],question:"Complete: 'This route is ___ than the old one.'",options:["more short","shorter","shortest"],answer:1,explain:"Use shorter to compare two routes."},
      {title:"Disagree without sounding rude",intro:"Acknowledge the other person's idea before sharing a different view. Phrases such as I see what you mean and I understand your point keep a discussion respectful.",examples:[["मैं आपकी बात समझता हूँ, लेकिन मेरी राय अलग है।","I see your point, but I have a different view.","Acknowledge before disagreeing"],["क्या हम एक और विकल्प देख सकते हैं?","Could we look at another option?","Suggest an alternative"],["मुझे लगता है कि इसमें थोड़ा जोखिम है।","I think there may be some risk involved.","Use measured language"],["आपकी बात सही है। चलिए बीच का रास्ता निकालते हैं।","That's a fair point. Let's find a middle ground.","Move toward agreement"],["क्या मैं अपना कारण समझा सकता हूँ?","Could I explain my reason?","Ask to add your view"]],question:"Which reply is respectful when you disagree?",options:["That idea is stupid.","I see your point, but I have a concern.","No. You are wrong."],answer:1,explain:"It recognises the other view and introduces your concern calmly."},
      {title:"Tell a short story in sequence",intro:"Use sequencing words to make events easy to follow: at first, then, after that, eventually and in the end. Keep each event in a logical order.",examples:[["शुरुआत में मुझे रास्ता नहीं पता था।","At first, I didn't know the way.","Introduce the starting situation"],["फिर मैंने एक राहगीर से पूछा।","Then I asked someone for directions.","Show the next event"],["उसके बाद मैं सही बस में बैठ गया।","After that, I got on the right bus.","Continue the sequence"],["आख़िरकार मैं समय पर पहुँच गया।","Eventually, I arrived on time.","Finish with the result"],["यह अनुभव मुझे लंबे समय तक याद रहेगा।","I'll remember this experience for a long time.","Add a reflection"]],question:"Which phrase is useful for introducing the final result?",options:["At first","Eventually","Meanwhile, at the start"],answer:1,explain:"Eventually signals the result after a sequence of events."},
      {title:"Handle an unexpected change",intro:"When plans change, explain what has changed, how it affects the plan and what you suggest doing next.",examples:[["मीटिंग का समय बदल गया है।","The meeting time has changed.","State the change"],["मुझे पता है कि इससे आपकी योजना प्रभावित हो सकती है।","I realise this may affect your plans.","Acknowledge the impact"],["क्या हम इसे कल सुबह कर सकते हैं?","Could we move it to tomorrow morning?","Suggest a practical alternative"],["कृपया बताइए कि क्या यह समय आपके लिए ठीक है।","Please let me know if that time works for you.","Confirm availability"],["आपकी सुविधा के अनुसार मैं समय बदल सकता हूँ।","I can adjust the time if that works better for you.","Offer flexibility"]],question:"What should a useful change-of-plan message include?",options:["Only 'plans changed'.","The change, its impact and a suggested next step.","An unrelated explanation."],answer:1,explain:"People need to know what changed and what happens next."},
      {title:"Use conditionals for real situations",intro:"Use if + present simple to talk about a possible future situation. The result clause often uses will, can or may.",examples:[["अगर बारिश हुई तो हम अंदर रहेंगे।","If it rains, we'll stay inside.","If + present, will + verb"],["अगर आपको मदद चाहिए तो मुझे बताइए।","If you need help, let me know.","A practical offer"],["अगर मैं जल्दी खत्म करूँगा तो फ़ोन करूँगा।","If I finish early, I'll call.","Possible future condition"],["अगर बस छूट गई तो हम अगली बस लेंगे।","If we miss the bus, we'll take the next one.","Plan for a possible outcome"],["अगर आपको कोई सवाल हो तो मुझे कॉल कीजिए।","If you have any questions, give me a call.","Offer support"]],question:"Choose the correct conditional.",options:["If it will rain, we stay home.","If it rains, we'll stay home.","If rains, we will staying home."],answer:1,explain:"In a real future conditional, use present simple after if."},
      {title:"Summarise and confirm next steps",intro:"A good summary repeats the main decision and who will do what by when. This prevents confusion after a meeting or phone call.",examples:[["तो हमने शुक्रवार तक रिपोर्ट भेजने का फैसला किया है।","So we've agreed to send the report by Friday.","Summarise the decision"],["मैं पहला ड्राफ़्ट तैयार करूँगा।","I'll prepare the first draft.","State your responsibility"],["नेहा आँकड़ों की जाँच करेंगी।","Neha will check the figures.","Name the next owner"],["क्या हम सब इस योजना पर सहमत हैं?","Are we all happy with this plan?","Confirm shared understanding"],["मैं मीटिंग के बाद मुख्य बातें ईमेल कर दूँगा।","I'll email the main points after the meeting.","Document the agreement"]],question:"Which sentence clearly confirms an action and deadline?",options:["We do report sometime.","I'll send the final version by Friday.","Maybe report soon."],answer:1,explain:"It gives a clear action and a specific deadline."}
    ]
  }
};
function readLocalArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
const storedLevel = (() => { try { return localStorage.getItem("100ni-level"); } catch { return null; } })();
let selectedLevel = Object.prototype.hasOwnProperty.call(lessonSets, storedLevel) ? storedLevel : "beginner";
let completedLessons = readLocalArray("100ni-completed-lessons").filter(item => typeof item === "string");
// Short placement check: this is a starting recommendation, not a formal exam.
const placementQuestions = [
  {q:"Choose the correct greeting.",hint:"किसी से सुबह मिलने पर क्या कहेंगे?",a:["Good morning.","Good night yesterday.","I morning good."],correct:0,level:0,why:"“Good morning” is a common morning greeting."},
  {q:"Complete: “I ___ happy.”",hint:"मैं खुश हूँ।",a:["is","am","are"],correct:1,level:0,why:"Use “am” with “I”: I am happy."},
  {q:"Choose the natural sentence.",hint:"मैं रोज़ काम पर जाता हूँ।",a:["I go to work every day.","I goes to work every day.","I going work every day."],correct:0,level:1,why:"Use “I go” for a regular action."},
  {q:"Complete: “She has lived here ___ 2022.”",hint:"वह 2022 से यहाँ रह रही है।",a:["for","since","during"],correct:1,level:1,why:"Use “since” with a starting point in time."},
  {q:"Choose the best response: “Would you mind opening the window?”",hint:"यह एक विनम्र अनुरोध है।",a:["Not at all. I’ll open it.","Yes, I would mind opening yesterday.","I am open window."],correct:0,level:2,why:"“Not at all. I’ll open it” is a natural, polite response."},
  {q:"Choose the clearest sentence.",hint:"अपनी राय और कारण स्पष्ट रूप से बताइए।",a:["Despite it was raining, we went out.","Although it was raining, we went out.","Although raining, but we went out."],correct:1,level:2,why:"“Although” correctly introduces a contrast clause."}
];
let placementIndex=0,placementScore=0,placementSuggested="beginner";
function renderPlacementQuestion(){
 const item=placementQuestions[placementIndex];
 $("#placementStep").textContent="Question "+(placementIndex+1)+" of "+placementQuestions.length;
 $("#placementProgress").style.width=(placementIndex/placementQuestions.length*100)+"%";
 $("#placementQuestion").textContent=item.q;$("#placementHint").textContent=item.hint;$("#placementFeedback").textContent="";
 $("#placementOptions").innerHTML="";
 item.a.forEach((option,index)=>{const button=document.createElement("button");button.type="button";button.textContent=option;button.addEventListener("click",()=>{
  const correct=index===item.correct;if(correct){placementScore++;placementSuggested=placementScore>=5?"intermediate":placementScore>=3?"basic":"beginner";}
  $("#placementFeedback").textContent=(correct?"✓ Correct! ":"Not quite. ")+item.why;
  [...$("#placementOptions").querySelectorAll("button")].forEach((choice,i)=>{choice.disabled=true;if(i===item.correct)choice.classList.add("answer-correct");else if(i===index)choice.classList.add("answer-wrong");});
  const next=document.createElement("button");next.type="button";next.className="button button-primary placement-next";next.textContent=placementIndex===placementQuestions.length-1?"See my suggested level →":"Next question →";
  next.addEventListener("click",()=>{placementIndex++;if(placementIndex<placementQuestions.length)renderPlacementQuestion();else showPlacementResult();});
  $("#placementOptions").append(next);
 });$("#placementOptions").append(button);});
}
function showPlacementResult(){
 const labels={beginner:"Absolute Beginner",basic:"Basic & Everyday",intermediate:"Intermediate"};
 const correct=placementScore;
 placementSuggested=correct>=5?"intermediate":correct>=3?"basic":"beginner";
 $("#placementStep").textContent="Your result · "+correct+"/"+placementQuestions.length+" correct";
 $("#placementProgress").style.width="100%";$("#placementQuestion").textContent="Your suggested starting level";
 $("#placementHint").textContent="This quick check is only a guide. You can change levels whenever you like.";
 $("#placementOptions").innerHTML="";$("#placementFeedback").textContent="";
 $("#placementResult").hidden=false;$("#placementResult").textContent=labels[placementSuggested]+" — "+(placementSuggested==="beginner"?"Start with simple words, sentence order and everyday phrases.":placementSuggested==="basic"?"You know some foundations. Build confidence with daily conversations and grammar.":"You’re ready to practise longer sentences, polite expressions and more complex grammar.");
 $("#usePlacementLevel").hidden=false;
 localStorage.setItem("100ni-placement-result",JSON.stringify({level:placementSuggested,score:correct,date:new Date().toISOString().slice(0,10)}));
}
$("#startPlacement").addEventListener("click",()=>{$("#placementPanel").hidden=false;placementIndex=0;placementScore=0;$("#placementResult").hidden=true;$("#usePlacementLevel").hidden=true;renderPlacementQuestion();$("#placementPanel").scrollIntoView({behavior:"smooth",block:"center"});});
$("#closePlacement").addEventListener("click",()=>{$("#placementPanel").hidden=true;});
$("#usePlacementLevel").addEventListener("click",()=>{
  const previousLevel=selectedLevel;
  const previousProgress=lessonSets[previousLevel].lessons.filter((lesson,index)=>completedLessons.includes(previousLevel+"-"+index)).length;
  selectedLevel=placementSuggested;localStorage.setItem("100ni-level",selectedLevel);renderCourses();$("#placementPanel").hidden=true;
  document.querySelectorAll(".course-switch-note").forEach(node=>node.remove());
  const note=document.createElement("p");note.className="course-switch-note";note.setAttribute("role","status");
  note.textContent="You scored "+placementScore+"/6. Switching to "+lessonSets[selectedLevel].course+". Your "+lessonSets[previousLevel].course+" progress ("+previousProgress+"/10) is saved — switch back anytime.";
  $("#courseTitle").insertAdjacentElement("afterend",note);
  $("#courseList").scrollIntoView({behavior:"smooth",block:"start"});
});
$("#courseLevelSwitch").addEventListener("change",event=>{
  const courseLevel = {beginner:1,basic:2,intermediate:3,intermediatePlus:4}[event.target.value] || 1;
  if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(courseLevel, "This course")) {
    event.target.value = selectedLevel; return;
  }
  selectedLevel=event.target.value;localStorage.setItem("100ni-level",selectedLevel);
  document.querySelectorAll(".course-switch-note").forEach(node=>node.remove());renderCourses();
});

function updateCourseProgress() {
  const set = lessonSets[selectedLevel];
  const completed = set.lessons.filter((lesson,index) => completedLessons.includes(selectedLevel + "-" + index)).length;
  $("#courseProgress").textContent = completed + " of " + set.lessons.length + " lessons completed";
  $("#courseProgressFill").style.width = (completed / set.lessons.length * 100) + "%";
}
function updateContinueLearningCard() {
  const set = lessonSets[selectedLevel];
  const nextIndex = set.lessons.findIndex((lesson,index) => !completedLessons.includes(selectedLevel + "-" + index));
  const title = $("#continueTitle"), description = $("#continueDescription"), button = $("#continueLearningButton");
  if (nextIndex < 0) {
    title.textContent = "You completed this level!";
    description.textContent = "Explore another level or revisit any lesson to keep improving.";
    button.textContent = "Explore learning levels →";
  } else {
    title.textContent = set.lessons[nextIndex].title;
    description.textContent = "Next in " + set.course + " · Lesson " + (nextIndex + 1) + " of " + set.lessons.length;
    button.textContent = "Continue lesson →";
  }
  button.onclick = () => {
    openAppPage("learn");
    renderCourses();
    if (nextIndex >= 0) document.querySelectorAll("#courseList .course-row")[nextIndex]?.click();
    else $("#courseList").scrollIntoView({behavior:"smooth",block:"start"});
  };
}
let activeLessonIndex = 0;
let lessonQuizCorrect = [false, false];
let lessonSpeechRate = 0.72;
function completeCurrentLesson(index, lesson) {
  const key = selectedLevel + "-" + index;
  if (!completedLessons.includes(key)) {
    completedLessons.push(key);
    localStorage.setItem("100ni-completed-lessons", JSON.stringify(completedLessons));
    recordLearningActivity("lesson", "Completed: " + lesson.title);
  }
  $("#lessonCompleteSummary").textContent = "You completed both questions and practised: " + lesson.title + ".";
  $("#lessonComplete").hidden = false;
  $("#lessonComplete").scrollIntoView({behavior:"smooth",block:"nearest"});
  updateCourseProgress();
  updateContinueLearningCard();
  window.NI_STAGE?.refresh();
}
function buildLessonQuestion(question, options, answer, feedback, container, onCorrect) {
  $(container).innerHTML = "";
  $(feedback).textContent = "";
  options.forEach((option, optionIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    button.addEventListener("click", () => {
      const correct = optionIndex === answer;
      if (correct) {
        $(feedback).textContent = "✓ Correct! " + (onCorrect.explain || "Good work.").replace(/^\s*✓?\s*Correct!\s*/i, "");
        $(feedback).style.color = "#18845e";
        [...$(container).querySelectorAll("button")].forEach(item => {
          item.disabled = true;
          if (item === button) item.classList.add("answer-correct");
        });
        onCorrect.done();
      } else {
        $(feedback).textContent = "Not quite. Try another answer.";
        $(feedback).style.color = "#a45b32";
        button.disabled = true;
        button.classList.add("answer-wrong");
      }
    });
    $(container).append(button);
  });
}
function renderCourses() {
  const set = lessonSets[selectedLevel];
  $("#courseTitle").textContent = set.course;
  const courseSwitch=$("#courseLevelSwitch"); if(courseSwitch) courseSwitch.value=selectedLevel;
  document.querySelectorAll("[data-level]").forEach(button => button.classList.toggle("selected", button.dataset.level === selectedLevel));
  $("#courseList").innerHTML = "";
  set.lessons.forEach((lesson, index) => {
    const row = document.createElement("button");
    row.className = "course-row"; row.type = "button"; row.dataset.lesson = String(index + 1);
    const number = document.createElement("span"); number.className = "lesson-number";
    const lessonState = window.NI_STAGE ? window.NI_STAGE.lessonState("course", selectedLevel + "-" + index) : "current";
    row.classList.toggle("ni-locked-item", lessonState === "locked");
    number.textContent = lessonState === "done" ? "✓" : lessonState === "locked" ? "🔒" : "▶";
    const detail = document.createElement("span"); const title = document.createElement("b"); title.textContent = lesson.title;
    const subtitle = document.createElement("small");
    subtitle.textContent = lessonState === "done" ? "Completed · Review anytime"
      : lessonState === "locked" ? "Locked · Complete the previous lesson to open this one"
      : "5-minute guided lesson · goal, examples and practice";
    detail.append(title, subtitle);
    const time = document.createElement("span"); time.className = "lesson-time"; time.textContent = lessonState === "locked" ? "🔒" : "5 min →";
    row.append(number, detail, time); row.addEventListener("click", () => openLesson(index)); $("#courseList").append(row);
  });
  $("#lessonView").hidden = true; $("#courseList").hidden = false;
  document.body.classList.remove("lesson-active");
  updateCourseProgress();
  updateContinueLearningCard();
}
function openLesson(index) {
  if (window.NI_STAGE && !window.NI_STAGE.canOpenLesson("course", selectedLevel + "-" + index)) return;
  const lesson = lessonSets[selectedLevel].lessons[index];
  activeLessonIndex = index;
  lessonQuizCorrect = [false, false];
  lessonSpeechRate = 0.72;
  const examples = lesson.examples.slice(0, 4);
  const first = examples[0] || ["","",lesson.intro];
  $("#lessonEyebrow").textContent = "LESSON " + String(index + 1).padStart(2,"0") + " · " + selectedLevel.toUpperCase() + " · ABOUT 5 MIN";
  $("#lessonTitle").textContent = lesson.title;
  $("#lessonGoalEnglish").textContent = first[1];
  $("#lessonGoalHindi").textContent = first[0];
  $("#lessonIntro").textContent = lesson.intro;
  $("#lessonAudioStatus").textContent = "Choose Listen on an example. If audio is unavailable, the English sentence will be shown here.";
  $("#lessonContrast").innerHTML = "";
  const contrastHindi = document.createElement("b"); contrastHindi.textContent = first[0];
  const contrastEnglish = document.createElement("strong"); contrastEnglish.textContent = first[1];
  const contrastTip = document.createElement("small"); contrastTip.textContent = first[2] || "Notice the word order and the verb.";
  $("#lessonContrast").append(contrastHindi, contrastEnglish, contrastTip);
  $("#lessonExamples").innerHTML = "";
  examples.forEach(([hindi, english, tip]) => {
    const card = document.createElement("div"); card.className = "lesson-example lesson-audio-example";
    const hi = document.createElement("small"); hi.textContent = hindi;
    const en = document.createElement("b"); en.textContent = english;
    const note = document.createElement("small"); note.textContent = tip;
    const listen = document.createElement("button"); listen.type = "button"; listen.className = "copy-button"; listen.textContent = "🔊 Listen";
    listen.addEventListener("click", () => speak(english, $("#lessonAudioStatus"), lessonSpeechRate));
    card.append(hi,en,note,listen); $("#lessonExamples").append(card);
  });
  document.querySelectorAll("[data-lesson-rate]").forEach(button => {
    const active = Number(button.dataset.lessonRate) === lessonSpeechRate;
    button.classList.toggle("selected", active); button.setAttribute("aria-pressed", String(active));
    button.onclick = () => {
      lessonSpeechRate = Number(button.dataset.lessonRate);
      document.querySelectorAll("[data-lesson-rate]").forEach(item => {
        const selected = item === button; item.classList.toggle("selected", selected); item.setAttribute("aria-pressed", String(selected));
      });
      $("#lessonAudioStatus").textContent = lessonSpeechRate < 1 ? "Slow speed selected." : "Normal speed selected.";
    };
  });
  $("#lessonSpeakingText").textContent = first[1];
  $("#lessonSpeakingHindi").textContent = first[0];
  $("#lessonComplete").hidden = true;
  $("#lessonCheckHeading").textContent = "Two-question quick check";
  const questionOne = lesson.question;
  buildLessonQuestion(questionOne, lesson.options, lesson.answer, "#checkpointFeedback", "#checkpointOptions", {
    explain: lesson.explain,
    done: () => { lessonQuizCorrect[0] = true; if (lessonQuizCorrect.every(Boolean)) completeCurrentLesson(index, lesson); }
  });
  const secondExample = examples[1] || first;
  const alternatives = [secondExample, examples[2] || first, examples[3] || examples[0] || first];
  $("#checkpointQuestionTwo").textContent = "2. Which English sentence means: “" + secondExample[0] + "”";
  buildLessonQuestion($("#checkpointQuestionTwo").textContent, alternatives.map(item => item[1]), 0, "#checkpointFeedbackTwo", "#checkpointOptionsTwo", {
    explain: "Good job. You matched the Hindi meaning to the English sentence.",
    done: () => { lessonQuizCorrect[1] = true; if (lessonQuizCorrect.every(Boolean)) completeCurrentLesson(index, lesson); }
  });
  $("#checkpointQuestion").textContent = "1. " + questionOne;
  $("#courseList").hidden = true; $("#lessonView").hidden = false;
  document.body.classList.add("lesson-active");
  $("#lessonView").scrollIntoView({behavior:"smooth",block:"start"});
}
$("#nextLessonButton").addEventListener("click", () => {
  const nextIndex = activeLessonIndex + 1;
  if (nextIndex < lessonSets[selectedLevel].lessons.length) openLesson(nextIndex);
  else renderCourses();
});
$("#startLessonSpeaking").addEventListener("click", () => {
  const phrase = $("#lessonSpeakingText").textContent;
  $("#practiceText").value = phrase;
  document.body.classList.remove("lesson-active");
  openAppPage("practice");
  navigateToTarget($("#pronunciation"));
});
document.querySelectorAll("[data-level]").forEach((button) => button.addEventListener("click", () => {
  const courseLevel = {beginner:1,basic:2,intermediate:3,intermediatePlus:4}[button.dataset.level] || 1;
  if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(courseLevel, "This level")) return;
  selectedLevel = button.dataset.level; localStorage.setItem("100ni-level", selectedLevel); renderCourses();
}));
window.NI_COURSE_TITLES = Object.fromEntries(Object.entries(lessonSets).map(([course, set]) => [course, set.lessons.map((lesson) => lesson.title)]));
window.NI_RERENDER_COURSES = () => renderCourses();
window.NI_OPEN_COURSE = (course, index) => {
  selectedLevel = course; localStorage.setItem("100ni-level", course);
  openAppPage("learn"); renderCourses(); openLesson(index);
};
$("#backToLessons").addEventListener("click", renderCourses);
renderCourses();

// Device-only activity history. A day counts only after a real learning action.
let learningActivity = readLocalArray("100ni-activity").filter(item => item && typeof item === "object" && typeof item.date === "string" && typeof item.label === "string");
let learningActivityDays = readLocalArray("100ni-activity-days").filter(date => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date));
learningActivity.forEach(item => { if (item.date && !learningActivityDays.includes(item.date)) learningActivityDays.push(item.date); });
learningActivityDays = [...new Set(learningActivityDays)].sort().reverse().slice(0,365);
localStorage.setItem("100ni-activity-days", JSON.stringify(learningActivityDays));
function localDateKey(date = new Date()) {
  const year = date.getFullYear(), month = String(date.getMonth()+1).padStart(2,"0"), day = String(date.getDate()).padStart(2,"0");
  return year + "-" + month + "-" + day;
}
function recordLearningActivity(type, label) {
  const entry = { date: localDateKey(), type, label, time: new Date().toISOString() };
  learningActivity.unshift(entry);
  learningActivity = learningActivity.slice(0, 120);
  if (!learningActivityDays.includes(entry.date)) { learningActivityDays.unshift(entry.date); learningActivityDays = learningActivityDays.slice(0, 365); localStorage.setItem("100ni-activity-days", JSON.stringify(learningActivityDays)); }
  localStorage.setItem("100ni-activity", JSON.stringify(learningActivity));
  renderDashboardProgress();
}
function getActivityStats() {
  const dates = [...new Set(learningActivityDays)].sort().reverse();
  const today = localDateKey();
  const yesterdayDate = new Date(); yesterdayDate.setDate(yesterdayDate.getDate()-1);
  let streak = 0, cursor = new Date();
  if (!dates.includes(today) && !dates.includes(localDateKey(yesterdayDate))) return {streak:0,week:dates.filter(date => { const diff=(new Date(today+"T12:00:00")-new Date(date+"T12:00:00"))/86400000; return diff>=0&&diff<7; }).length};
  if (!dates.includes(today)) cursor = yesterdayDate;
  while (dates.includes(localDateKey(cursor))) { streak++; cursor.setDate(cursor.getDate()-1); }
  const week = dates.filter(date => { const diff=(new Date(today+"T12:00:00")-new Date(date+"T12:00:00"))/86400000; return diff>=0&&diff<7; }).length;
  return {streak,week};
}
function renderActivityHistory() {
  const list=$("#activityHistory");
  if (!list) return;
  list.innerHTML="";
  if (!learningActivity.length) {
    const empty=document.createElement("p"); empty.className="empty-vocab";
    empty.textContent="Complete a lesson, quiz or practice activity to see your history here.";
    list.append(empty); return;
  }
  learningActivity.slice(0,6).forEach(item => {
    const row=document.createElement("div"); row.className="activity-row";
    const marker=document.createElement("span"); marker.className="activity-marker"; marker.textContent=item.type==="lesson"?"📘":item.type==="quiz"?"⚡":item.type==="word"?"🔤":"💬";
    const detail=document.createElement("span"); detail.className="activity-detail";
    const label=document.createElement("b"); label.textContent=item.label;
    const date=document.createElement("small"); date.textContent=item.date;
    detail.append(label,date); row.append(marker,detail); list.append(row);
  });
}

function renderWeeklyActivity() {
  const chart = $("#weeklyActivityChart");
  if (!chart) return;
  chart.replaceChildren();
  const days = Array.from({length:7}, (_,index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = localDateKey(date);
    return { key, label: date.toLocaleDateString(undefined, {weekday:"short"}), count: Math.min(learningActivity.filter(item => item.date === key).length, 3) };
  });
  days.forEach(day => {
    const column = document.createElement("div");
    column.className = "weekly-day";
    column.setAttribute("aria-label", day.label + ": " + day.count + " learning actions");
    const count = document.createElement("small");
    count.textContent = String(day.count);
    const track = document.createElement("span");
    track.className = "weekly-bar-track";
    const fill = document.createElement("span");
    fill.className = "weekly-bar-fill";
    fill.style.height = Math.max(day.count ? Math.min(day.count / 3 * 100, 100) : 0, day.count ? 8 : 0) + "%";
    track.append(fill);
    const label = document.createElement("b");
    label.textContent = day.label;
    column.append(count, track, label);
    chart.append(column);
  });
}
function renderDashboardProgress() {
  const lessons=Array.isArray(completedLessons)?completedLessons.length:0;
  const words=Array.isArray(savedVocabulary)?savedVocabulary.length:0;
  const mistakes=Array.isArray(savedMistakes)?savedMistakes.length:0;
  const best=Number(localStorage.getItem("100ni-daily-quiz-best")||0);
  $("#progressLessons").textContent=String(lessons);
  $("#progressWords").textContent=String(words);
  $("#progressMistakes").textContent=String(mistakes);
  $("#progressQuiz").textContent=best?best+"/5":"—";
  const activity=getActivityStats();
  $("#progressStreak").textContent=String(activity.streak);
  $("#progressWeek").textContent=activity.week+"/7";
  const todayActions = learningActivity.filter(item => item.date === localDateKey()).length;
  const dailyGoalCount = Math.min(todayActions,3);
  $("#dailyGoalText").textContent = dailyGoalCount + "/3 learning actions" + (dailyGoalCount >= 3 ? " · Goal reached!" : "");
  $("#dailyGoalFill").style.width = (dailyGoalCount / 3 * 100) + "%";
  document.querySelectorAll('[data-daily-goal-count], [data-legacy-ref="dailyGoalText"]').forEach(node => { node.textContent = dailyGoalCount + "/3 learning actions" + (dailyGoalCount >= 3 ? " · Goal reached!" : ""); });
  document.querySelectorAll('[data-legacy-ref="dailyGoalFill"]').forEach(node => { node.style.width = (dailyGoalCount / 3 * 100) + "%"; });
  renderWeeklyActivity();
  renderActivityHistory();
  updateCourseProgress();
  updateContinueLearningCard();
}
document.querySelectorAll("[data-say]").forEach((button) => button.addEventListener("click", () => speak(button.dataset.say)));


// Listening practice, quick challenge, grammar lab and local vocabulary book.
// Section shortcut clicks are handled by the shared navigation router above.
const listeningLibrary = {
  work: {title:"A quick chat at work",script:"Good morning, Ravi. Are you free for a minute? I need your help with the delivery schedule for today.",meaning:"सुप्रभात, रवि। क्या आपके पास एक मिनट है? मुझे आज के डिलीवरी शेड्यूल में आपकी मदद चाहिए।",question:"What does the speaker need?",options:["A day off","Help with the schedule","A new phone"],answer:1,explain:"The speaker needs help with the delivery schedule."},
  store: {title:"Asking for help at a store",script:"Excuse me. Could you tell me where the milk is? I checked the drinks section, but I cannot find it.",meaning:"माफ़ कीजिए। क्या आप बता सकते हैं कि दूध कहाँ है? मैंने ड्रिंक्स वाला सेक्शन देख लिया है, लेकिन मुझे दूध नहीं मिला।",question:"What is the customer looking for?",options:["Milk","A new shirt","The checkout"],answer:0,explain:"The customer is looking for milk."},
  appointment: {title:"Booking an appointment",script:"Hello, I would like to book an appointment for Friday afternoon. Do you have anything available after 2 PM?",meaning:"नमस्ते, मैं शुक्रवार दोपहर के लिए अपॉइंटमेंट बुक करना चाहता/चाहती हूँ। क्या दो बजे के बाद कोई समय उपलब्ध है?",question:"When would the caller like the appointment?",options:["Monday morning","Friday after 2 PM","Saturday evening"],answer:1,explain:"The caller asks for Friday after 2 PM."},
  travel: {"title":"Asking for directions","script":"Excuse me. Could you tell me how to get to the train station? Should I turn left at the next street?","meaning":"माफ़ कीजिए। क्या आप बता सकते हैं कि ट्रेन स्टेशन कैसे पहुँचना है? क्या मुझे अगली सड़क पर बाएँ मुड़ना चाहिए?","question":"Where does the visitor want to go?","options":["The train station","The airport","The shopping centre"],"answer":0,"explain":"The visitor asks for directions to the train station."},
  phone: {"title":"A phone call from work","script":"Hi, this is Daniel from the office. The meeting has moved to 3 PM. Could you let Priya know?","meaning":"नमस्ते, मैं ऑफिस से डैनियल बोल रहा हूँ। मीटिंग अब दोपहर 3 बजे होगी। क्या आप प्रिया को बता सकते हैं?","question":"What changed?","options":["The meeting room","The meeting time","The meeting date"],"answer":1,"explain":"The meeting has moved to 3 PM, so the time changed."},
  restaurant: {"title":"Ordering at a café","script":"Could I have a chicken sandwich and a glass of water, please? No onions, if possible. Is that okay?","meaning":"क्या मुझे एक चिकन सैंडविच और एक गिलास पानी मिल सकता है? अगर हो सके तो प्याज़ मत डालिए। क्या यह ठीक है?","question":"What does the customer request without?","options":["Tomatoes","Cheese","Onions"],"answer":2,"explain":"The customer asks for the sandwich without onions."},
  neighbour: {"title":"Talking to a neighbour","script":"Hello! I am your new neighbour from apartment 204. We moved in yesterday. Please let me know if the music is ever too loud.","meaning":"नमस्ते! मैं अपार्टमेंट 204 से आपका नया पड़ोसी हूँ। हम कल यहाँ आए हैं। अगर कभी संगीत ज़्यादा तेज़ हो तो कृपया मुझे बता दीजिए।","question":"When did the neighbours move in?","options":["Yesterday","Last week","This morning"],"answer":0,"explain":"The speaker says they moved in yesterday."},
  meeting: {"title":"A short team meeting","script":"Before we finish, let's review the tasks. Maya will prepare the report, I will contact the supplier, and we will meet again on Thursday.","meaning":"खत्म करने से पहले, चलिए कामों की समीक्षा करते हैं। माया रिपोर्ट तैयार करेंगी, मैं सप्लायर से संपर्क करूँगा, और हम गुरुवार को फिर मिलेंगे।","question":"Who will prepare the report?","options":["The speaker","Maya","The supplier"],"answer":1,"explain":"Maya is responsible for preparing the report."}
};
function renderListeningTask() {
  const task = listeningLibrary[$("#listeningPicker").value] || listeningLibrary.work;
  $("#listeningQuestion").parentElement.hidden = true;
  $("#revealListening").hidden = true;
  $("#listenStory").textContent = "▶ Listen to conversation";
  $("#listeningStatus").textContent = "Listen to the conversation before answering.";
  $("#listeningTitle").textContent = task.title;
  $("#listeningScript").textContent = task.script;
  $("#listeningScript").hidden = false;
  $("#listeningMeaning").textContent = task.meaning;
  $("#listeningMeaning").hidden = true;
  $("#revealListening").textContent = "Show Hindi meaning";
  $("#listeningQuestion").textContent = task.question;
  $("#listeningFeedback").textContent = "";
  $("#listeningOptions").innerHTML = "";
  task.options.forEach((option,index) => {
    const button = document.createElement("button"); button.type = "button"; button.textContent = option;
    button.dataset.correct = String(index === task.answer);
    button.addEventListener("click", () => {
      $("#listeningScript").hidden = false;
      if (index === task.answer) {
        $("#listeningFeedback").textContent = "✓ Correct! " + task.explain;
        [...$("#listeningOptions").querySelectorAll("button")].forEach(choice => { choice.disabled = true; if (choice.dataset.correct === "true") choice.classList.add("answer-correct"); });
        recordLearningActivity("practice", "Listening: " + task.title);
      } else {
        $("#listeningFeedback").textContent = "Not quite. Listen again and try once more.";
        button.disabled = true; button.classList.add("answer-wrong");
      }
    });
    $("#listeningOptions").append(button);
  });
}
let lastListeningValue = $("#listeningPicker").value;
$("#listeningPicker").addEventListener("change", (event) => {
  const order = ["work","store","appointment","travel","phone","restaurant","neighbour","meeting"];
  const level = order.indexOf(event.target.value) >= 6 ? 3 : order.indexOf(event.target.value) >= 4 ? 2 : 1;
  if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(level, "This listening task")) {
    event.target.value = lastListeningValue; return;
  }
  lastListeningValue = event.target.value;
  renderListeningTask();
});
$("#listenStory").addEventListener("click", () => {
  const questionPanel = $("#listeningQuestion").parentElement;
  questionPanel.hidden = false;
  $("#revealListening").hidden = false;
  $("#listenStory").textContent = "↻ Listen again";
  speak($("#listeningScript").textContent, $("#listeningStatus"));
});
$("#revealListening").addEventListener("click", () => {
  const meaning = $("#listeningMeaning"); meaning.hidden = !meaning.hidden;
  $("#revealListening").textContent = meaning.hidden ? "Show Hindi meaning" : "Hide Hindi meaning";
});
renderListeningTask();
const dailyQuizQuestionBank = [
  { topic:"Grammar", question:"Choose the correct sentence.", options:["She go to work every day.","She goes to work every day.","She going to work every day."], answer:1, explanation:"With he, she or it in the simple present, add -s or -es: she goes." },
  { topic:"Sentence order", question:"Choose the natural English sentence for “मैं पानी पीता हूँ।”", options:["I water drink.","I drink water.","Drink water I."], answer:1, explanation:"English usually follows Subject + Verb + Object: I + drink + water." },
  { topic:"Polite English", question:"You need someone to repeat something. What sounds polite?", options:["Say again.","Repeat now.","Could you repeat that, please?"], answer:2, explanation:"Could you… please? is a polite way to make a request." },
  { topic:"Vocabulary", question:"What does “confident” mean?", options:["आत्मविश्वासी","थका हुआ","भूखा"], answer:0, explanation:"Confident means feeling sure about yourself: आत्मविश्वासी." },
  { topic:"Past tense", question:"Complete: “Yesterday, we ___ a movie.”", options:["watch","watched","watching"], answer:1, explanation:"Yesterday refers to the past. The past form of watch is watched." }
,
  { topic:"Articles", question:"Complete: “I saw ___ elephant at the zoo.”", options:["a","an","the"], answer:1, explanation:"Use an before a vowel sound: an elephant." },
  { topic:"Prepositions", question:"Complete: “Your keys are ___ the table.”", options:["in","on","at"], answer:1, explanation:"Use on when something is resting on a surface." },
  { topic:"Present continuous", question:"Complete: “She ___ cooking dinner right now.”", options:["are","is","am"], answer:1, explanation:"Use is with she: she is cooking." },
  { topic:"Present perfect", question:"Complete: “They have ___ the report.”", options:["finish","finished","finishing"], answer:1, explanation:"Use have + past participle: have finished." },
  { topic:"First conditional", question:"Complete: “If it rains, we ___ stay home.”", options:["will","would have","are"], answer:0, explanation:"For a real future possibility, use if + present simple, then will + base verb." }
];
const dailyQuizDayNumber = Math.floor(new Date(localDateKey() + "T12:00:00").getTime() / 86400000);
const dailyQuizStartIndex = dailyQuizDayNumber % dailyQuizQuestionBank.length;
const dailyQuizQuestions = Array.from({length:5}, (_,offset) => dailyQuizQuestionBank[(dailyQuizStartIndex + offset) % dailyQuizQuestionBank.length]);
let dailyQuizIndex = 0, dailyQuizScore = 0, dailyQuizActivityRecorded = false;
const DAILY_QUIZ_PROGRESS_KEY = "100ni-daily-quiz-progress";
const DAILY_QUIZ_LAST_KEY = "100ni-daily-quiz-last";
let dailyQuizAnswers = Array(dailyQuizQuestions.length).fill(null);
let dailyQuizCompleted = false;
function saveDailyQuizProgress() {
  try {
    localStorage.setItem(DAILY_QUIZ_PROGRESS_KEY, JSON.stringify({
      date: localDateKey(), index: dailyQuizIndex, answers: dailyQuizAnswers,
      score: dailyQuizScore, completed: dailyQuizCompleted,
      activityRecorded: dailyQuizActivityRecorded
    }));
  } catch {}
}
function applyDailyQuizAnswerStyle(button, correct) {
  button.classList.add(correct ? "answer-correct" : "answer-wrong");
  button.style.setProperty("background-color", correct ? "#e9f8ef" : "#fff2f0", "important");
  button.style.setProperty("border-color", correct ? "#79c49f" : "#e6b4ae", "important");
  button.style.setProperty("color", correct ? "#145b3d" : "#85453e", "important");
  button.style.setProperty("opacity", "1", "important");
}
function finishDailyQuiz() {
  dailyQuizCompleted = true;
  const best = Math.max(Number(localStorage.getItem("100ni-daily-quiz-best") || 0), dailyQuizScore);
  try {
    localStorage.setItem("100ni-daily-quiz-best", String(best));
    localStorage.setItem(DAILY_QUIZ_LAST_KEY, JSON.stringify({score:dailyQuizScore,total:dailyQuizQuestions.length,date:localDateKey()}));
  } catch {}
  saveDailyQuizProgress();
  $("#dailyQuizProgress").style.width = "100%";
  $("#dailyQuizQuestion").textContent = "You completed today's challenge!";
  $("#dailyQuizOptions").innerHTML = "";
  $("#dailyQuizFeedback").textContent = "";
  $("#dailyQuizNext").hidden = true;
  $("#dailyQuizResult").hidden = false;
  $("#dailyQuizResult").textContent = "You scored " + dailyQuizScore + " out of " + dailyQuizQuestions.length + ". " + (dailyQuizScore === 5 ? "Excellent work!" : dailyQuizScore >= 3 ? "Good effort — review the explanations and try again." : "Keep practising. Every attempt helps you improve.");
  $("#dailyQuizRestart").hidden = false;
  $("#dailyQuizShare").hidden = false;
  renderDashboardProgress();
}
function renderDailyQuizQuestion() {
  if (dailyQuizCompleted) return;
  const item = dailyQuizQuestions[dailyQuizIndex];
  const selected = dailyQuizAnswers[dailyQuizIndex];
  $("#dailyQuizStep").textContent = "Question " + (dailyQuizIndex + 1) + " of " + dailyQuizQuestions.length + " · " + item.topic;
  $("#dailyQuizScore").textContent = "Score: " + dailyQuizScore;
  $("#dailyQuizProgress").style.width = (dailyQuizIndex / dailyQuizQuestions.length * 100) + "%";
  $("#dailyQuizQuestion").textContent = item.question;
  $("#dailyQuizFeedback").textContent = "";
  $("#dailyQuizNext").hidden = selected === null;
  $("#dailyQuizNext").textContent = dailyQuizIndex === dailyQuizQuestions.length - 1 ? "See my result →" : "Next question →";
  $("#dailyQuizOptions").innerHTML = "";
  item.options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = option;
    if (selected !== null) {
      button.disabled = true;
      if (index === item.answer) applyDailyQuizAnswerStyle(button, true);
      else if (index === selected) applyDailyQuizAnswerStyle(button, false);
    }
    button.addEventListener("click", () => {
      if (dailyQuizAnswers[dailyQuizIndex] !== null || dailyQuizCompleted) return;
      dailyQuizAnswers[dailyQuizIndex] = index;
      const correct = index === item.answer;
      if (correct) dailyQuizScore++;
      $("#dailyQuizScore").textContent = "Score: " + dailyQuizScore;
      $("#dailyQuizFeedback").textContent = (correct ? "✓ Correct! " : "Not quite. ") + item.explanation;
      $("#dailyQuizFeedback").style.color = correct ? "#18845e" : "#a45b32";
      [...$("#dailyQuizOptions").querySelectorAll("button")].forEach((choice, choiceIndex) => {
        choice.disabled = true;
        if (choiceIndex === item.answer) applyDailyQuizAnswerStyle(choice, true);
        else if (choiceIndex === index) applyDailyQuizAnswerStyle(choice, false);
      });
      $("#dailyQuizNext").hidden = false;
      $("#dailyQuizNext").textContent = dailyQuizIndex === dailyQuizQuestions.length - 1 ? "See my result →" : "Next question →";
      if (dailyQuizIndex === dailyQuizQuestions.length - 1 && !dailyQuizActivityRecorded) {
        recordLearningActivity("quiz", "Daily quiz: " + dailyQuizScore + "/" + dailyQuizQuestions.length);
        dailyQuizActivityRecorded = true;
      }
      saveDailyQuizProgress();
    });
    $("#dailyQuizOptions").append(button);
  });
  if (selected !== null) {
    const correct = selected === item.answer;
    $("#dailyQuizFeedback").textContent = (correct ? "✓ Correct! " : "Not quite. ") + item.explanation;
    $("#dailyQuizFeedback").style.color = correct ? "#18845e" : "#a45b32";
  }
}
$("#dailyQuizNext").addEventListener("click", () => {
  if (dailyQuizAnswers[dailyQuizIndex] === null || dailyQuizCompleted) return;
  if (dailyQuizIndex < dailyQuizQuestions.length - 1) {
    dailyQuizIndex++;
    saveDailyQuizProgress();
    renderDailyQuizQuestion();
  } else finishDailyQuiz();
});
$("#dailyQuizShare").addEventListener("click", async () => {
  const text = "I scored " + dailyQuizScore + "/" + dailyQuizQuestions.length + " in the 100NI English challenge. Practise English with me: " + window.location.origin + window.location.pathname;
  try {
    if (navigator.share) { await navigator.share({title:"My 100NI English challenge score",text}); $("#dailyQuizShareStatus").textContent="Share sheet opened."; }
    else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); $("#dailyQuizShareStatus").textContent="Score copied. Share it on WhatsApp or Telegram."; }
    else $("#dailyQuizShareStatus").textContent=text;
  } catch (error) {
    if (error?.name !== "AbortError") $("#dailyQuizShareStatus").textContent="Sharing is not available here. Your score is " + dailyQuizScore + "/" + dailyQuizQuestions.length + ".";
  }
});
$("#dailyQuizRestart").addEventListener("click", () => {
  dailyQuizIndex = 0; dailyQuizScore = 0; dailyQuizActivityRecorded = false;
  dailyQuizAnswers = Array(dailyQuizQuestions.length).fill(null); dailyQuizCompleted = false;
  try { localStorage.removeItem(DAILY_QUIZ_PROGRESS_KEY); localStorage.removeItem(DAILY_QUIZ_LAST_KEY); } catch {}
  $("#dailyQuizResult").hidden = true; $("#dailyQuizRestart").hidden = true; $("#dailyQuizShare").hidden = true;
  $("#dailyQuizShareStatus").textContent = ""; renderDailyQuizQuestion();
});
(function restoreDailyQuiz() {
  let progress = null, last = null;
  try {
    progress = JSON.parse(localStorage.getItem(DAILY_QUIZ_PROGRESS_KEY) || "null");
    last = JSON.parse(localStorage.getItem(DAILY_QUIZ_LAST_KEY) || "null");
  } catch {}
  if (progress && progress.date === localDateKey() && Array.isArray(progress.answers) && progress.answers.length === dailyQuizQuestions.length) {
    dailyQuizAnswers = progress.answers.map((answer, index) => Number.isInteger(answer) && answer >= 0 && answer < dailyQuizQuestions[index].options.length ? answer : null);
    dailyQuizIndex = Math.min(Math.max(0, Number(progress.index) || 0), dailyQuizQuestions.length - 1);
    dailyQuizScore = dailyQuizAnswers.reduce((total, answer, index) => total + (answer === dailyQuizQuestions[index].answer ? 1 : 0), 0);
    dailyQuizActivityRecorded = Boolean(progress.activityRecorded);
    dailyQuizCompleted = Boolean(progress.completed);
  } else if (last && last.date === localDateKey() && last.total === dailyQuizQuestions.length) {
    dailyQuizScore = Math.max(0, Math.min(dailyQuizQuestions.length, Number(last.score) || 0));
    dailyQuizCompleted = true;
    dailyQuizActivityRecorded = true;
  }
  if (dailyQuizCompleted) finishDailyQuiz();
  else { saveDailyQuizProgress(); renderDailyQuizQuestion(); }
})();
const grammarNotes = {
  present:["Simple present","Use it for routines and facts. With he, she or it, usually add -s or -es to the verb.","रोज़ होने वाले काम या सामान्य सच बताने के लिए।","I work every day. · She works every day."],
  presentContinuous:["Present continuous","Use am/is/are + verb-ing for an action happening now or around the present time.","अभी हो रहे काम के लिए am/is/are + verb-ing का प्रयोग करें।","I am learning English. · They are waiting outside."],
  past:["Simple past","Use the past form for finished actions. Regular verbs often add -ed; irregular verbs change (go → went).","बीते हुए और पूरे हो चुके कामों के लिए।","I worked yesterday. · We went home early."],
  presentPerfect:["Present perfect","Use have/has + past participle for past actions connected to now or life experience. Do not use a finished time such as yesterday with this form.","बीते काम का आज से संबंध या जीवन का अनुभव बताने के लिए।","I have finished my work. · She has visited Delhi."],
  future:["Talking about the future","Use will for a decision or prediction. Use going to for a plan or intention.","आने वाले समय की बात या योजना बताने के लिए।","I will call you later. · We are going to travel next week."],
  question:["Asking questions","With am, is and are, put the verb before the subject: “Where are you?” Use do/does for many present-simple questions.","सवाल बनाते समय helping verb को subject से पहले रखें।","Where do you work? · Are you ready?"],
  modals:["Modal verbs","Can talks about ability or possibility; should gives advice; must expresses a strong rule or necessity. Follow a modal with the base verb.","Can क्षमता, should सलाह और must ज़रूरत या नियम बताता है। इनके बाद verb का base form आता है।","I can swim. · You should practise. · We must leave."],
  articles:["A, an and the","Use a/an for one non-specific countable noun. Choose an before a vowel sound. Use the for something specific or already known.","A/an किसी एक सामान्य चीज़ के लिए और the किसी खास चीज़ के लिए। An vowel sound से पहले आता है।","I saw a dog. · She ate an apple. · The dog was friendly."]
};
function renderGrammarNote(pattern = $("#grammarPattern").value) {
  const note=grammarNotes[pattern] || grammarNotes.present, box=$("#grammarExplanation"); box.innerHTML="";
  const title=document.createElement("b"); title.textContent=note[0];
  const body=document.createElement("p"); body.textContent=note[1];
  const hindi=document.createElement("p"); hindi.className="hindi-line"; hindi.textContent=note[2];
  const example=document.createElement("p"); example.className="grammar-example"; example.textContent="Examples: " + note[3];
  box.append(title,body,hindi,example);
}
$("#grammarPattern").addEventListener("change", (event) => renderGrammarNote(event.target.value));
renderGrammarNote();
const dailyWordBank = [
  {word:"Confident",pronunciation:"/ˈkɒn.fɪ.dənt/ · adjective",meaning:"आत्मविश्वासी — feeling sure about yourself.",example:"I feel confident when I practise."},
  {word:"Reliable",pronunciation:"/rɪˈlaɪ.ə.bəl/ · adjective",meaning:"भरोसेमंद — someone or something you can trust.",example:"My colleague is reliable and helpful."},
  {word:"Improve",pronunciation:"/ɪmˈpruːv/ · verb",meaning:"सुधारना — to make something better.",example:"I want to improve my English."},
  {word:"Appreciate",pronunciation:"/əˈpriː.ʃi.eɪt/ · verb",meaning:"सराहना करना / आभारी होना — to value something or be thankful.",example:"I appreciate your time and support."},
  {word:"Available",pronunciation:"/əˈveɪ.lə.bəl/ · adjective",meaning:"उपलब्ध — ready to be used or free to meet.",example:"Are you available this afternoon?"},
  {word:"Convenient",pronunciation:"/kənˈviː.ni.ənt/ · adjective",meaning:"सुविधाजनक — easy or suitable for your needs.",example:"Is 5 PM a convenient time?"},
  {word:"Hesitate",pronunciation:"/ˈhez.ɪ.teɪt/ · verb",meaning:"हिचकिचाना — to pause because you feel unsure.",example:"Do not hesitate to ask a question."},
  {word:"Opportunity",pronunciation:"/ˌɒp.əˈtjuː.nə.ti/ · noun",meaning:"अवसर — a chance to do something.",example:"This is a good opportunity to learn."},
  {word:"Patient",pronunciation:"/ˈpeɪ.ʃənt/ · adjective",meaning:"धैर्यवान — able to wait calmly.",example:"Be patient with yourself while learning."},
  {word:"Schedule",pronunciation:"/ˈʃed.juːl/ · noun",meaning:"समय-सारणी — a plan of times for activities.",example:"I will check my work schedule."},
  {word:"Comfortable",pronunciation:"/ˈkʌm.fə.tə.bəl/ · adjective",meaning:"आरामदायक / सहज — relaxed and at ease.",example:"I feel comfortable speaking with my team."},
  {word:"Recommend",pronunciation:"/ˌrek.əˈmend/ · verb",meaning:"सिफ़ारिश करना — to suggest something as a good choice.",example:"Could you recommend a good book?"}
];
const dailyWordDate = Math.floor(new Date(localDateKey() + "T12:00:00").getTime() / 86400000);
const todayWord = dailyWordBank[((dailyWordDate % dailyWordBank.length) + dailyWordBank.length) % dailyWordBank.length];
let savedVocabulary = readLocalArray("100ni-vocabulary").filter(item => item && typeof item === "object" && typeof item.word === "string");
function renderDailyWord() {
  $("#wordOfDay").textContent = todayWord.word;
  $("#wordOfDayPronunciation").textContent = todayWord.pronunciation;
  $("#wordOfDayMeaning").textContent = todayWord.meaning;
  $("#wordOfDayExample").textContent = todayWord.example;
  const saved = savedVocabulary.some(item => item.word.toLowerCase() === todayWord.word.toLowerCase());
  $("#saveWordOfDay").disabled = saved;
  $("#saveWordOfDay").textContent = saved ? "✓ Saved to word book" : "＋ Save word";
}
function vocabularyReviewDate(offset = 0) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + offset);
  return localDateKey(date);
}
function ensureVocabularyReview(item) {
  if (!item.review || typeof item.review !== "object") item.review = { due: vocabularyReviewDate(), interval: 0, repetitions: 0, lastReviewed: null };
  if (typeof item.review.due !== "string") item.review.due = vocabularyReviewDate();
  if (!Number.isFinite(item.review.interval)) item.review.interval = 0;
  if (!Number.isFinite(item.review.repetitions)) item.review.repetitions = 0;
  return item.review;
}
function persistVocabulary() {
  localStorage.setItem("100ni-vocabulary", JSON.stringify(savedVocabulary));
}
function getVocabularyDueWords() {
  const today = localDateKey();
  return savedVocabulary.filter(item => ensureVocabularyReview(item).due <= today);
}
function saveVocabularyWord(word, meaning) {
  const cleanWord = word.trim(), cleanMeaning = meaning.trim();
  if (!cleanWord || !cleanMeaning) return false;
  const exists = savedVocabulary.some(item => item.word.toLowerCase() === cleanWord.toLowerCase());
  if (!exists) {
    savedVocabulary.unshift({word:cleanWord,meaning:cleanMeaning,review:{due:vocabularyReviewDate(),interval:0,repetitions:0,lastReviewed:null}});
    persistVocabulary();
    renderVocabulary();
    recordLearningActivity("word", "Saved vocabulary: " + cleanWord);
    return true;
  }
  renderVocabulary();
  renderDashboardProgress();
  return false;
}
function renderVocabulary() {
  const list=$("#vocabularyList"); list.innerHTML="";
  const dueCount = getVocabularyDueWords().length;
  $("#vocabDueCount").textContent = dueCount + (dueCount === 1 ? " word due today" : " words due today");
  $("#vocabReviewHint").textContent = dueCount ? "Start with these words. You can also review your full list anytime." : savedVocabulary.length ? "You are up to date. Review all words to keep them fresh." : "Save a word to begin building your personal review list.";
  $("#startVocabReview").disabled = savedVocabulary.length === 0;
  if(!savedVocabulary.length){const empty=document.createElement("p");empty.className="empty-vocab";empty.textContent="Your saved words will appear here.";list.append(empty);return;}
  savedVocabulary.forEach((item,index)=>{
    const review = ensureVocabularyReview(item);
    const row=document.createElement("div");row.className="vocab-row";
    const words=document.createElement("span");const word=document.createElement("b");word.textContent=item.word;const meaning=document.createElement("small");meaning.textContent=item.meaning;words.append(word,meaning);
    const due=document.createElement("small");due.className="vocab-review-date";due.textContent=review.due <= localDateKey() ? "Due for review" : "Next review: " + review.due;words.append(due);
    const remove=document.createElement("button");remove.type="button";remove.textContent="Remove";remove.setAttribute("aria-label","Remove "+item.word);
    remove.addEventListener("click",()=>{savedVocabulary.splice(index,1);persistVocabulary();renderVocabulary();renderDashboardProgress();});
    row.append(words,remove);list.append(row);
  });
  persistVocabulary();
}
$("#saveVocab").addEventListener("click",()=>{
  const word=$("#vocabWord").value.trim(), meaning=$("#vocabMeaning").value.trim();
  if(!word||!meaning){$("#vocabWord").focus();return;}
  saveVocabularyWord(word,meaning);
  $("#vocabWord").value="";$("#vocabMeaning").value="";
});
renderVocabulary();
renderDailyWord();
$("#wordOfDayListen").addEventListener("click", () => speak(todayWord.word, $("#wordOfDayStatus")));
$("#saveWordOfDay").addEventListener("click", () => {
  const saved = saveVocabularyWord(todayWord.word, todayWord.meaning);
  $("#saveWordOfDay").textContent = saved ? "✓ Saved to word book" : "Already in word book";
  $("#saveWordOfDay").disabled = true;
});

let vocabReviewQueue = [];
let vocabReviewIndex = 0;
let vocabNeedsPractice = 0;
let vocabReviewRetried = new Set();
function renderVocabFlashcard() {
  const review = $("#vocabReview");
  const start = $("#startVocabReview");
  if (vocabReviewIndex >= vocabReviewQueue.length) {
    review.hidden = false;
    $("#vocabReviewWord").textContent = "Review complete!";
    $("#vocabReviewMeaning").hidden = true;
    $("#vocabReviewCount").textContent = vocabReviewQueue.length + " review steps";
    $("#vocabReveal").hidden = true;
    $("#vocabAgain").hidden = true;
    $("#vocabKnow").hidden = true;
    $("#endVocabReview").hidden = true;
    $("#vocabReviewStatus").textContent = vocabNeedsPractice ? "You revisited " + vocabNeedsPractice + " word(s). They are scheduled for tomorrow — keep going!" : "Excellent. Your next reviews have been scheduled using spaced repetition.";
    start.disabled = savedVocabulary.length === 0;
    start.textContent = "Start smart review";
    renderVocabulary();
    recordLearningActivity("practice", "Completed smart vocabulary review");
    return;
  }
  const item = vocabReviewQueue[vocabReviewIndex];
  review.hidden = false;
  $("#vocabReviewWord").textContent = item.word;
  $("#vocabReviewMeaning").textContent = item.meaning;
  $("#vocabReviewMeaning").hidden = true;
  $("#vocabReviewCount").textContent = "Card " + (vocabReviewIndex + 1) + " of " + vocabReviewQueue.length;
  $("#vocabReveal").hidden = false;
  $("#vocabAgain").hidden = false;
  $("#vocabKnow").hidden = false;
  $("#endVocabReview").hidden = false;
  $("#vocabReveal").textContent = "Show Hindi meaning";
  $("#vocabReviewStatus").textContent = "Think of the meaning first, then reveal it to check.";
}
$("#startVocabReview").addEventListener("click", () => {
  if (!savedVocabulary.length) return;
  const due = getVocabularyDueWords();
  const selected = due.length ? due : savedVocabulary;
  vocabReviewQueue = [...selected].sort((a,b) => ensureVocabularyReview(a).due.localeCompare(ensureVocabularyReview(b).due));
  vocabReviewIndex = 0;
  vocabNeedsPractice = 0;
  vocabReviewRetried = new Set();
  $("#startVocabReview").textContent = "Reviewing…";
  $("#startVocabReview").disabled = true;
  renderVocabFlashcard();
});
$("#vocabReveal").addEventListener("click", () => {
  const meaning = $("#vocabReviewMeaning");
  meaning.hidden = !meaning.hidden;
  $("#vocabReveal").textContent = meaning.hidden ? "Show Hindi meaning" : "Hide Hindi meaning";
});
$("#vocabAgain").addEventListener("click", () => {
  const item = vocabReviewQueue[vocabReviewIndex];
  const review = ensureVocabularyReview(item);
  review.interval = 0;
  review.repetitions = 0;
  review.due = vocabularyReviewDate(1);
  review.lastReviewed = localDateKey();
  if (!vocabReviewRetried.has(item.word.toLowerCase())) {
    vocabReviewRetried.add(item.word.toLowerCase());
    vocabReviewQueue.push(item);
  }
  vocabNeedsPractice++;
  persistVocabulary();
  vocabReviewIndex++;
  renderVocabFlashcard();
});
$("#vocabKnow").addEventListener("click", () => {
  const item = vocabReviewQueue[vocabReviewIndex];
  const review = ensureVocabularyReview(item);
  const intervals = [1, 3, 7, 14, 30, 60, 90];
  review.repetitions = Math.min(review.repetitions + 1, intervals.length);
  review.interval = intervals[review.repetitions - 1];
  review.due = vocabularyReviewDate(review.interval);
  review.lastReviewed = localDateKey();
  persistVocabulary();
  vocabReviewIndex++;
  renderVocabFlashcard();
});
$("#endVocabReview").addEventListener("click", () => {
  $("#vocabReview").hidden = true;
  $("#startVocabReview").disabled = savedVocabulary.length === 0;
  $("#startVocabReview").textContent = "Review saved words";
});

function openLessonTutor(question = "") {
  const title=$("#lessonTitle").textContent || "this lesson";
  const lesson = lessonSets[selectedLevel].lessons.find(item => item.title === title);
  activeLessonContext = lesson ? JSON.stringify({title:lesson.title,introduction:lesson.intro,examples:lesson.examples,checkpoint:lesson.question}) : "";
  $("#chatInput").value=question ? "About my lesson, " + title + ": " + question : "I am learning about " + title + ". Can you explain it in simple English with examples?";
  if (typeof window.NI_OPEN_CHAT === "function") window.NI_OPEN_CHAT();
}
$("#askTutorFromLesson").addEventListener("click", () => openLessonTutor());
$("#askTutorFromLearn")?.addEventListener("click", () => openLessonTutor());
const LessonSpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let lessonRecognition = null;
$("#lessonHelpMic").addEventListener("click", () => {
  if (!LessonSpeechRecognition) {
    $("#lessonHelpStatus").textContent = "Voice questions are not supported in this browser. You can type your question instead.";
    return;
  }
  if (lessonRecognition) { try { lessonRecognition.stop(); } catch {} }
  lessonRecognition = new LessonSpeechRecognition();
  lessonRecognition.lang = $("#lessonHelpLanguage").value;
  lessonRecognition.interimResults = false;
  lessonRecognition.maxAlternatives = 1;
  const mic = $("#lessonHelpMic");
  lessonRecognition.onstart = () => { mic.disabled = true; mic.textContent = "Listening…"; $("#lessonHelpStatus").textContent = "Speak your question now. You can review the words before sending."; };
  lessonRecognition.onresult = event => {
    const heard = event.results[0][0].transcript;
    const input = $("#lessonHelpInput");
    input.value = (input.value.trim() ? input.value.trim() + " " : "") + heard;
    $("#lessonHelpStatus").textContent = "Voice captured. Review your question, then tap Ask tutor.";
    input.focus();
  };
  lessonRecognition.onerror = event => {
    const messages = {"not-allowed":"Microphone permission was blocked. Allow microphone access to use voice questions.","no-speech":"No speech was heard. Try again or type your question.","network":"Voice recognition needs an internet connection in this browser.","audio-capture":"No microphone was found."};
    $("#lessonHelpStatus").textContent = messages[event.error] || "Voice input could not start. Please try again.";
  };
  lessonRecognition.onend = () => { mic.disabled = false; mic.textContent = "🎙 Speak"; };
  try { lessonRecognition.start(); } catch { $("#lessonHelpStatus").textContent = "Please wait a moment, then try the microphone again."; }
});
$("#askLessonQuestion").addEventListener("click", () => {
  const question=$("#lessonHelpInput").value.trim();
  if(!question){$("#lessonHelpStatus").textContent="Type your question first, in Hindi, Hinglish or English.";$("#lessonHelpInput").focus();return;}
  $("#lessonHelpStatus").textContent="Opening your tutor with this lesson context…";
  openLessonTutor(question);
});
$("#lessonHelpInput").addEventListener("keydown", event => { if(event.key==="Enter") $("#askLessonQuestion").click(); });


// Short bilingual stories: meanings are revealed only when the learner asks.
const storyLibrary = {
  firstDay: {
    title:"My First Day at Work", intro:"A simple story about starting a new job.", level:"Beginner · Everyday life",
    lines:[
      ["Ravi started a new job on Monday.","रवि ने सोमवार को नई नौकरी शुरू की।"],
      ["He felt a little nervous, but his manager welcomed him.","वह थोड़ा घबराया हुआ था, लेकिन उसके मैनेजर ने उसका स्वागत किया।"],
      ["A colleague showed him where everything was.","एक सहकर्मी ने उसे हर चीज़ की जगह दिखाई।"],
      ["By the end of the day, Ravi felt more confident.","दिन के अंत तक रवि को अधिक आत्मविश्वास महसूस हुआ।"]
    ],
    question:"How did Ravi feel by the end of the day?", options:["More confident","Angry with his manager","Ready to go on holiday"], answer:0,
    explanation:"The last sentence says Ravi felt more confident."
  },
  helpfulNeighbour: {
    title:"A Helpful Neighbour", intro:"A short story about kindness in a neighbourhood.", level:"Beginner · Community",
    lines:[
      ["Meena saw her neighbour carrying two heavy bags.","मीना ने अपने पड़ोसी को दो भारी बैग उठाते हुए देखा।"],
      ["She walked over and asked, “Would you like some help?”","वह पास गई और पूछा, “क्या आपको थोड़ी मदद चाहिए?”"],
      ["Her neighbour smiled and gave her one bag.","उसके पड़ोसी ने मुस्कुराकर उसे एक बैग दे दिया।"],
      ["They talked for a few minutes and became friends.","उन्होंने कुछ मिनट बात की और दोस्त बन गए।"]
    ],
    question:"What did Meena offer to do?", options:["Carry a bag","Cook dinner","Drive to work"], answer:0,
    explanation:"Meena offered to help carry the heavy bags."
  },
  busJourney: {"title":"A Bus Journey","intro":"Practise asking about public transport.","level":"Beginner · Travel","lines":[["Aman arrived at the bus stop early.","अमन बस स्टॉप पर जल्दी पहुँच गया।"],["He checked the number on the front of the bus.","उसने बस के आगे लिखा नंबर देखा।"],["He asked the driver, “Does this bus go downtown?”","उसने ड्राइवर से पूछा, “क्या यह बस डाउनटाउन जाती है?”"],["The driver said yes and told him the fare.","ड्राइवर ने हाँ कहा और उसे किराया बताया।"],["Aman paid and found a seat near the window.","अमन ने पैसे दिए और खिड़की के पास सीट ढूँढ ली।"]],"question":"What did Aman ask the driver?","options":["Where to buy a ticket","Whether the bus goes downtown","When the bus was built"],"answer":1,"explanation":"Aman asked whether the bus went downtown."},
  groceryTrip: {"title":"At the Grocery Store","intro":"Learn useful shopping words and questions.","level":"Beginner · Shopping","lines":[["Neha went to the grocery store after work.","नेहा काम के बाद किराने की दुकान गई।"],["She needed milk, bread and some apples.","उसे दूध, ब्रेड और कुछ सेब चाहिए थे।"],["She checked the price of the apples before choosing them.","सेब चुनने से पहले उसने उनकी कीमत देखी।"],["At the checkout, she asked for a paper bag.","बिलिंग काउंटर पर उसने पेपर बैग माँगा।"],["She thanked the cashier and went home.","उसने कैशियर को धन्यवाद दिया और घर चली गई।"]],"question":"What did Neha ask for at the checkout?","options":["A paper bag","A bus ticket","A receipt for a phone"],"answer":0,"explanation":"Neha asked for a paper bag at the checkout."},
  englishHabit: {"title":"A Small Daily Habit","intro":"A short story about building confidence through practice.","level":"Beginner · Learning","lines":[["Every morning, Kabir learns five new English words.","हर सुबह कबीर अंग्रेज़ी के पाँच नए शब्द सीखता है।"],["He writes one sentence with each word.","वह हर शब्द से एक वाक्य लिखता है।"],["On his way to work, he listens to a short English conversation.","काम पर जाते समय वह एक छोटी अंग्रेज़ी बातचीत सुनता है।"],["At first, speaking feels difficult.","शुरुआत में बोलना मुश्किल लगता है।"],["After a few weeks, he notices that he speaks more confidently.","कुछ हफ्तों बाद, वह महसूस करता है कि अब वह अधिक आत्मविश्वास से बोलता है।"]],"question":"What does Kabir do every morning?","options":["He watches a movie","He learns five new words","He calls his manager"],"answer":1,"explanation":"The first sentence says Kabir learns five new English words every morning."},
  helpfulCustomer: {"title":"Helping a Customer","intro":"Practise a simple workplace conversation.","level":"Basic · Work","lines":[["Sara works at the customer service desk.","सारा ग्राहक सेवा डेस्क पर काम करती है।"],["A customer asks where to return an item.","एक ग्राहक पूछता है कि सामान कहाँ लौटाना है।"],["Sara explains the return process step by step.","सारा वापसी की प्रक्रिया एक-एक करके समझाती है।"],["The customer asks whether a receipt is required.","ग्राहक पूछता है कि क्या रसीद ज़रूरी है।"],["Sara confirms that the receipt will make the process easier.","सारा बताती है कि रसीद से प्रक्रिया आसान हो जाएगी।"]],"question":"What does the customer want to know?","options":["How to return an item","How to apply for a job","Where to park a car"],"answer":0,"explanation":"The customer asks where and how to return an item."}
  ,
  newCity: {title:"Finding My Way in a New City",intro:"Practise asking for directions and checking details.",level:"Intermediate · Travel",lines:[["After moving to a new city, Arjun needed to find the public library.","नए शहर में आने के बाद अर्जुन को सार्वजनिक पुस्तकालय ढूँढना था।"],["He checked the map, but the streets looked confusing.","उसने नक्शा देखा, लेकिन सड़कें उलझी हुई लग रही थीं।"],["He asked a passer-by whether the library was within walking distance.","उसने एक राहगीर से पूछा कि क्या पुस्तकालय पैदल जाने की दूरी पर है।"],["The woman explained that he should cross the park and turn left at the lights.","महिला ने बताया कि उसे पार्क पार करके सिग्नल पर बाएँ मुड़ना चाहिए।"],["Arjun repeated the directions to make sure he had understood.","अर्जुन ने यह पक्का करने के लिए रास्ता दोहराया कि वह समझ गया है।"],["He thanked her and reached the library ten minutes later.","उसने उन्हें धन्यवाद दिया और दस मिनट बाद पुस्तकालय पहुँच गया।"]],question:"Why did Arjun repeat the directions?",options:["To check that he understood them","To ask for a bus ticket","To change the library hours"],answer:0,explanation:"He repeated the directions to confirm that he had understood."},
  clarifyInstructions: {title:"Asking for Clear Instructions",intro:"Learn how to clarify a task before starting it.",level:"Intermediate · Workplace",lines:[["Priya's supervisor asked her to prepare a short report before the afternoon meeting.","प्रिया के सुपरवाइज़र ने उससे दोपहर की मीटिंग से पहले एक छोटी रिपोर्ट तैयार करने को कहा।"],["Priya understood the topic, but she was unsure which figures to include.","प्रिया विषय समझ गई थी, लेकिन उसे यह स्पष्ट नहीं था कि कौन-से आँकड़े शामिल करने हैं।"],["Instead of guessing, she asked, “Would you like the weekly figures or the monthly summary?”","अंदाज़ा लगाने के बजाय उसने पूछा, “क्या आप साप्ताहिक आँकड़े चाहेंगे या मासिक सारांश?”"],["Her supervisor explained that the report should compare both periods.","उसके सुपरवाइज़र ने समझाया कि रिपोर्ट में दोनों अवधियों की तुलना होनी चाहिए।"],["Priya repeated the main points and confirmed the deadline.","प्रिया ने मुख्य बातें दोहराईं और अंतिम समय की पुष्टि की।"],["She completed the report with confidence.","उसने आत्मविश्वास के साथ रिपोर्ट पूरी की।"]],question:"What helped Priya avoid making the wrong report?",options:["She guessed the format","She asked a specific question","She ignored the deadline"],answer:1,explanation:"Priya clarified exactly which figures were needed before starting."},
  teamMeeting: {title:"A Better Team Meeting",intro:"Practise sharing ideas and agreeing on next steps.",level:"Intermediate · Communication",lines:[["The team meeting began with a review of the week's progress.","टीम की मीटिंग सप्ताह की प्रगति की समीक्षा के साथ शुरू हुई।"],["Everyone agreed that the new process had saved time.","सभी सहमत थे कि नई प्रक्रिया से समय बचा था।"],["Rohan noticed that a few customers were still waiting too long for replies.","रोहन ने देखा कि कुछ ग्राहकों को अब भी जवाब के लिए बहुत इंतज़ार करना पड़ रहा था।"],["He suggested creating a shared list to track unanswered messages.","उसने बिना जवाब वाले संदेशों पर नज़र रखने के लिए एक साझा सूची बनाने का सुझाव दिया।"],["His colleagues liked the idea and offered to test it for one week.","उसके सहकर्मियों को विचार पसंद आया और उन्होंने एक सप्ताह तक इसे आज़माने की पेशकश की।"],["Before finishing, the team agreed who would review the results.","समाप्त करने से पहले टीम ने तय किया कि परिणामों की समीक्षा कौन करेगा।"]],question:"What solution did Rohan suggest?",options:["Cancel the meetings","Create a shared list to track messages","Stop replying to customers"],answer:1,explanation:"Rohan suggested a shared list so unanswered messages could be tracked."},
  lostWallet: {title:"The Wallet at the Bus Stop",intro:"A story about reporting a problem and taking sensible action.",level:"Intermediate · Everyday life",lines:[["While waiting for the bus, Meera noticed a wallet on the bench.","बस का इंतज़ार करते समय मीरा ने बेंच पर एक बटुआ देखा।"],["She looked around, but nobody seemed to be searching for it.","उसने आसपास देखा, लेकिन कोई उसे ढूँढता हुआ नहीं दिखा।"],["She picked it up and took it to the nearby transit office.","उसने उसे उठाया और पास के ट्रांज़िट कार्यालय ले गई।"],["The staff member asked where she had found it and wrote down the details.","कर्मचारी ने पूछा कि उसे यह कहाँ मिला था और जानकारी लिख ली।"],["A few minutes later, the owner called the office and described the wallet.","कुछ मिनट बाद मालिक ने कार्यालय में फ़ोन करके बटुए का विवरण बताया।"],["The staff arranged for the owner to collect it safely.","कर्मचारियों ने मालिक के लिए उसे सुरक्षित रूप से लेने की व्यवस्था की।"]],question:"What did Meera do with the wallet?",options:["She kept it","She left it on the road","She handed it to the transit office"],answer:2,explanation:"Meera took the wallet to the nearby transit office."},
  appointmentChange: {title:"Changing a Doctor's Appointment",intro:"Practise explaining a schedule conflict politely.",level:"Intermediate · Appointments",lines:[["Kabir had a medical appointment on Thursday afternoon.","कबीर की गुरुवार दोपहर को डॉक्टर से अपॉइंटमेंट थी।"],["His manager then scheduled an important work meeting at the same time.","फिर उसके मैनेजर ने उसी समय एक ज़रूरी काम की मीटिंग रख दी।"],["Kabir called the clinic as soon as he noticed the conflict.","समय टकराने का पता चलते ही कबीर ने क्लिनिक में फ़ोन किया।"],["He explained the situation and asked whether another time was available.","उसने स्थिति समझाई और पूछा कि क्या कोई दूसरा समय उपलब्ध है।"],["The receptionist offered him a slot on Friday morning.","रिसेप्शनिस्ट ने उसे शुक्रवार सुबह का समय दिया।"],["Kabir repeated the new date and added it to his calendar.","कबीर ने नई तारीख दोहराई और उसे अपने कैलेंडर में लिख लिया।"]],question:"Why did Kabir contact the clinic?",options:["He wanted to cancel forever","His appointment conflicted with a work meeting","He had forgotten the clinic address"],answer:1,explanation:"The work meeting was scheduled at the same time as his appointment."},
  neighbourInvite: {title:"An Invitation from a Neighbour",intro:"Learn how to accept an invitation and ask a follow-up question.",level:"Intermediate · Community",lines:[["On Saturday, Anika met her neighbour while collecting the mail.","शनिवार को डाक लेते समय अनिका की मुलाक़ात अपने पड़ोसी से हुई।"],["The neighbour invited her to a small community gathering that evening.","पड़ोसी ने उसे शाम को होने वाली छोटी सामुदायिक सभा में बुलाया।"],["Anika thanked her and said she would be happy to come.","अनिका ने धन्यवाद दिया और कहा कि उसे आकर खुशी होगी।"],["She asked whether she should bring anything to share.","उसने पूछा कि क्या उसे बाँटने के लिए कुछ लाना चाहिए।"],["The neighbour suggested bringing a snack if it was convenient.","पड़ोसी ने सुझाव दिया कि सुविधा हो तो वह कुछ नाश्ता ला सकती है।"],["Anika brought fruit and enjoyed meeting people from the area.","अनिका फल लेकर आई और इलाके के लोगों से मिलकर खुश हुई।"]],question:"What follow-up question did Anika ask?",options:["Where is the nearest bank?","Should I bring anything to share?","Can you cancel the gathering?"],answer:1,explanation:"Anika asked whether she should bring something to share."},
  returnAtStore: {title:"Returning an Item to a Store",intro:"Practise explaining an issue and asking about a return.",level:"Intermediate · Shopping",lines:[["Dev bought a pair of headphones, but one side stopped working after two days.","देव ने हेडफ़ोन खरीदे, लेकिन दो दिन बाद उनका एक हिस्सा काम करना बंद कर गया।"],["He checked the receipt and returned to the store.","उसने रसीद देखी और दुकान वापस गया।"],["He explained the problem to the customer service assistant.","उसने ग्राहक सेवा कर्मचारी को समस्या समझाई।"],["The assistant asked whether he would prefer a replacement or a refund.","कर्मचारी ने पूछा कि क्या वह नया सामान लेना पसंद करेगा या पैसे वापस चाहता है।"],["Dev chose a replacement and asked how long it would take.","देव ने नया सामान लेना चुना और पूछा कि इसमें कितना समय लगेगा।"],["The assistant explained the process and gave him a collection date.","कर्मचारी ने प्रक्रिया समझाई और उसे सामान लेने की तारीख बताई।"]],question:"What did Dev choose?",options:["A replacement","A different store","A phone contract"],answer:0,explanation:"Dev chose to receive a replacement pair of headphones."},
  weekendPlan: {title:"Making Weekend Plans",intro:"Practise suggesting an activity and agreeing on a time.",level:"Intermediate · Social English",lines:[["Two friends wanted to meet after a busy week.","दो दोस्त व्यस्त सप्ताह के बाद मिलना चाहते थे।"],["Nisha suggested visiting the local market on Saturday.","निशा ने शनिवार को स्थानीय बाज़ार जाने का सुझाव दिया।"],["Aman liked the idea, but he had to finish some work in the morning.","अमन को विचार पसंद आया, लेकिन उसे सुबह कुछ काम पूरा करना था।"],["They agreed to meet at the entrance at two o'clock.","वे दो बजे प्रवेश द्वार पर मिलने के लिए सहमत हुए।"],["Nisha sent a message to confirm the plan.","निशा ने योजना की पुष्टि करने के लिए संदेश भेजा।"],["Both friends arrived on time and enjoyed the afternoon.","दोनों दोस्त समय पर पहुँचे और उन्होंने दोपहर का आनंद लिया।"]],question:"Why did they choose to meet at two o'clock?",options:["Aman had work in the morning","The market closed at noon","Nisha was travelling"],answer:0,explanation:"Aman needed the morning to finish some work."},
  feedbackLesson: {title:"Learning from Feedback",intro:"Practise receiving feedback positively and making a plan.",level:"Intermediate · Personal growth",lines:[["During a review, Sana's supervisor praised her careful work.","समीक्षा के दौरान सना के सुपरवाइज़र ने उसके सावधानीपूर्वक काम की तारीफ़ की।"],["He also suggested that she organise her updates more clearly.","उन्होंने यह भी सुझाव दिया कि वह अपने अपडेट अधिक स्पष्ट रूप से व्यवस्थित करे।"],["Sana listened without interrupting and asked for an example.","सना ने बीच में टोके बिना बात सुनी और एक उदाहरण माँगा।"],["Her supervisor showed her a simple format used by the team.","उसके सुपरवाइज़र ने उसे टीम द्वारा इस्तेमाल किया जाने वाला सरल प्रारूप दिखाया।"],["Sana decided to use the format in her next update.","सना ने अपने अगले अपडेट में उस प्रारूप का उपयोग करने का निर्णय लिया।"],["A week later, her messages were easier for everyone to follow.","एक सप्ताह बाद उसके संदेश सभी के लिए समझना आसान हो गए।"]],question:"How did Sana respond to the feedback?",options:["She ignored it","She asked for an example and tried the format","She stopped sending updates"],answer:1,explanation:"Sana asked for an example and applied the suggested format."},
  communityProject: {title:"A Community Clean-Up",intro:"Practise describing a shared project and dividing responsibilities.",level:"Intermediate · Community",lines:[["Residents decided to organise a clean-up in the neighbourhood park.","निवासियों ने मोहल्ले के पार्क में सफ़ाई अभियान आयोजित करने का फैसला किया।"],["They divided the work so that everyone had a clear responsibility.","उन्होंने काम बाँट दिया ताकि हर व्यक्ति की ज़िम्मेदारी स्पष्ट हो।"],["Some volunteers collected litter while others planted flowers.","कुछ स्वयंसेवकों ने कचरा इकट्ठा किया जबकि अन्य ने फूल लगाए।"],["A local shop provided drinking water for the volunteers.","एक स्थानीय दुकान ने स्वयंसेवकों के लिए पीने का पानी दिया।"],["By lunchtime, the paths were clean and the garden looked brighter.","दोपहर के भोजन तक रास्ते साफ़ थे और बगीचा अधिक सुंदर लग रहा था।"],["The residents agreed to meet again the following month.","निवासियों ने अगले महीने फिर मिलने पर सहमति जताई।"]],question:"Why did the residents divide the work?",options:["So everyone had a clear responsibility","To make the project more confusing","Because the park was closed"],answer:0,explanation:"They divided the work so that each volunteer knew their responsibility."}

};
function renderStory() {
  const story=storyLibrary[$("#storyPicker").value];
  $("#storyTitle").textContent=story.title; $("#storyIntro").textContent=story.intro; $("#storyLevel").textContent=story.level;
  $("#storyLines").innerHTML="";
  story.lines.forEach(([english,hindi],index)=>{
    const row=document.createElement("article"); row.className="story-line";
    const number=document.createElement("span"); number.className="story-line-number"; number.textContent=String(index+1).padStart(2,"0");
    const content=document.createElement("div"); content.className="story-line-content";
    const sentence=document.createElement("p"); sentence.textContent=english;
    const meaning=document.createElement("p"); meaning.className="story-hindi"; meaning.textContent=hindi; meaning.hidden=true;
    const actions=document.createElement("div"); actions.className="story-line-actions";
    const reveal=document.createElement("button"); reveal.type="button"; reveal.className="text-action"; reveal.textContent="Show Hindi meaning";
    reveal.addEventListener("click",()=>{meaning.hidden=!meaning.hidden;reveal.textContent=meaning.hidden?"Show Hindi meaning":"Hide Hindi meaning";});
    const listen=document.createElement("button"); listen.type="button"; listen.className="text-action"; listen.textContent="🔊 Listen";
    listen.addEventListener("click",()=>speak(english, $("#storyAudioStatus")));
    actions.append(reveal,listen); content.append(sentence,meaning,actions); row.append(number,content); $("#storyLines").append(row);
  });
  $("#storyQuestion").textContent=story.question; $("#storyFeedback").textContent=""; $("#storyOptions").innerHTML="";
  story.options.forEach((option,index)=>{const button=document.createElement("button");button.type="button";button.textContent=option;button.addEventListener("click",()=>{
    const correct=index===story.answer;$("#storyFeedback").textContent=(correct?"✓ Correct! ":"Not quite. ")+story.explanation;
    $("#storyFeedback").style.color=correct?"#18845e":"#a45b32";
    [...$("#storyOptions").querySelectorAll("button")].forEach((item,itemIndex)=>{item.disabled=true;if(itemIndex===story.answer)item.classList.add("answer-correct");else if(itemIndex===index)item.classList.add("answer-wrong");});
    if(correct){recordLearningActivity("practice", "Story completed: " + story.title);}
  });$("#storyOptions").append(button);});
}
let lastStoryValue = $("#storyPicker").value;
$("#storyPicker").addEventListener("change",(event)=>{
  const order = [...event.target.options].map((option) => option.value);
  const index = order.indexOf(event.target.value);
  const level = index >= 11 ? 3 : index >= 6 ? 2 : 1;
  if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(level, "This story")) {
    event.target.value = lastStoryValue; return;
  }
  lastStoryValue = event.target.value;
  renderStory();
});
$("#playStory").addEventListener("click",()=>speak(storyLibrary[$("#storyPicker").value].lines.map(line=>line[0]).join(" "), $("#storyAudioStatus")));
$("#revealAllStory").addEventListener("click",()=>{
  const meanings=[...$("#storyLines").querySelectorAll(".story-hindi")], reveal=meanings.some(item=>item.hidden);
  meanings.forEach(item=>{item.hidden=!reveal;});
  $("#storyLines").querySelectorAll(".story-line-actions button:first-child").forEach(button=>{button.textContent=reveal?"Hide Hindi meaning":"Show Hindi meaning";});
  $("#revealAllStory").textContent=reveal?"Hide all Hindi meanings":"Reveal all Hindi meanings";
});
renderStory();

// Learners choose which tutor corrections to keep in their device-only notebook.
let savedMistakes=readLocalArray("100ni-mistakes").filter(item => item && typeof item === "object" && typeof item.original === "string" && typeof item.natural === "string");
function renderMistakes(){
  const list=$("#mistakeList");list.innerHTML="";
  if(!savedMistakes.length){const empty=document.createElement("p");empty.className="empty-vocab";empty.textContent="Corrections you save from your tutor will appear here.";list.append(empty);return;}
  savedMistakes.forEach((item,index)=>{
    const card=document.createElement("article");card.className="mistake-entry";
    const original=document.createElement("small");original.textContent="YOUR ORIGINAL SENTENCE";
    const before=document.createElement("p");before.textContent=item.original;
    const corrected=document.createElement("small");corrected.textContent="A NATURAL WAY TO SAY IT";
    const after=document.createElement("p");after.className="mistake-correction";after.textContent=item.natural;
    card.append(original,before,corrected,after);
    if(item.hindi){const meaning=document.createElement("p");meaning.className="hindi-line";meaning.textContent=item.hindi;card.append(meaning);}
    if(item.explanation){const note=document.createElement("p");note.textContent=item.explanation;card.append(note);}
    const actions=document.createElement("div");actions.className="mistake-actions";
    const practise=document.createElement("button");practise.type="button";practise.className="text-action";practise.textContent="Practise corrected sentence 🔊";
    const practiseStatus=document.createElement("p");practiseStatus.className="status-text";practiseStatus.setAttribute("role","status");
    practise.addEventListener("click",()=>speak(item.natural,practiseStatus));
    const remove=document.createElement("button");remove.type="button";remove.className="text-action";remove.textContent="Remove";remove.addEventListener("click",()=>{savedMistakes.splice(index,1);localStorage.setItem("100ni-mistakes",JSON.stringify(savedMistakes));renderMistakes();renderDashboardProgress();});
    actions.append(practise,remove);card.append(actions,practiseStatus);list.append(card);
  });
}
renderMistakes();
renderDashboardProgress();

// Local-only learning backup: nothing is uploaded to an account or server.
const progressStorageKeys = [
  "100ni-level", "100ni-placement-result", "100ni-completed-lessons",
  "100ni-activity-days", "100ni-activity", "100ni-daily-quiz-best",
  "100ni-daily-quiz-last", "100ni-daily-quiz-progress", "100ni-vocabulary", "100ni-mistakes", "100ni-bookmarks-v1",
  "100ni-60day-v1", "100ni-tutor-history", "100ni-vocab-sr-v1", "100ni-deck-v1", "100ni-big-lessons-v1",
  "100ni-big-lessons-4-v1", "100ni-last-lesson-v1", "100ni-reminder-v1", "100ni-stage-v1"
];
const backupStatus = $("#backupStatus");
function setBackupStatus(message, isError = false) {
  backupStatus.textContent = message;
  backupStatus.classList.toggle("is-error", isError);
}
function validateProgressBackup(backup) {
  if (!backup || backup.format !== "100ni-progress-backup" || backup.version !== 1
      || !backup.progress || typeof backup.progress !== "object" || Array.isArray(backup.progress)) {
    throw new Error("This is not a supported 100NI backup file.");
  }
  const entries = Object.entries(backup.progress);
  if (entries.some(([key]) => !progressStorageKeys.includes(key))) {
    throw new Error("The backup does not contain recognised 100NI learning data.");
  }
  const dateIsValid = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
  for (const [key, raw] of entries) {
    if (typeof raw !== "string") throw new Error("The backup contains invalid data.");
    let value;
    try { value = JSON.parse(raw); } catch { throw new Error("The backup contains damaged learning data."); }
    if (["100ni-completed-lessons","100ni-activity-days","100ni-activity","100ni-vocabulary","100ni-mistakes","100ni-bookmarks-v1"].includes(key) && !Array.isArray(value)) {
      throw new Error("A saved learning list in this backup is invalid.");
    }
    if (key === "100ni-level" && !["beginner","basic","intermediate","intermediatePlus"].includes(value)) throw new Error("The saved learning level is invalid.");
    if (key === "100ni-daily-quiz-best" && (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 5)) throw new Error("The saved quiz score is invalid.");
    if (key === "100ni-daily-quiz-last" && (!value || !Number.isInteger(value.score) || value.score < 0 || value.score > 5 || value.total !== 5 || !dateIsValid(value.date))) throw new Error("The last quiz result is invalid.");
    if (key === "100ni-activity-days" && !value.every(dateIsValid)) throw new Error("The activity dates in this backup are invalid.");
    if (key === "100ni-activity" && !value.every(item => item && dateIsValid(item.date) && typeof item.type === "string" && typeof item.label === "string")) throw new Error("The activity history in this backup is invalid.");
    if (key === "100ni-vocabulary" && !value.every(item => item && typeof item.word === "string" && typeof item.meaning === "string")) throw new Error("The vocabulary list in this backup is invalid.");
    if (key === "100ni-mistakes" && !value.every(item => item && typeof item.original === "string" && typeof item.natural === "string")) throw new Error("The correction notebook in this backup is invalid.");
    if (key === "100ni-completed-lessons" && !value.every(item => typeof item === "string" && /^(beginner|basic|intermediate|intermediatePlus)-\d+$/.test(item))) throw new Error("The completed lesson list in this backup is invalid.");
    if (key === "100ni-bookmarks-v1" && !value.every(item => item && ["lesson","story"].includes(item.type) && typeof item.id === "string")) throw new Error("The saved library in this backup is invalid.");
    if (key === "100ni-placement-result" && (!value || typeof value !== "object" || Array.isArray(value))) throw new Error("The placement result in this backup is invalid.");
  }
  return Object.fromEntries(entries);
}
$("#exportProgress").addEventListener("click", () => {
  try {
    const progress = {};
    progressStorageKeys.forEach(key => {
      const value = localStorage.getItem(key);
      if (value !== null) progress[key] = value;
    });
    const backup = {format:"100ni-progress-backup",version:1,exportedAt:new Date().toISOString(),progress};
    const blob = new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "100ni-learning-backup-" + localDateKey() + ".json";
    document.body.append(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),1000);
    setBackupStatus("Backup downloaded. Keep the JSON file somewhere safe; it is not stored in your 100NI account.");
  } catch (error) {
    setBackupStatus("Could not create the backup. Check your browser's storage and download permissions.",true);
  }
});
$("#importProgressButton").addEventListener("click", () => $("#importProgressFile").click());
$("#importProgressFile").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 1024 * 1024) throw new Error("This backup is larger than 1 MB and cannot be restored.");
    const backup = JSON.parse(await file.text());
    const progress = validateProgressBackup(backup);
    if (!window.confirm("Restore this backup? Your current 100NI learning progress on this device will be replaced.")) return;
    progressStorageKeys.forEach(key => localStorage.removeItem(key));
    Object.entries(progress).forEach(([key,value]) => localStorage.setItem(key,value));
    setBackupStatus("Backup restored. Refreshing your learning space…");
    window.location.reload();
  } catch (error) {
    setBackupStatus(error.message || "Could not read this backup file.",true);
  } finally {
    event.target.value = "";
  }
});
$("#resetProgress").addEventListener("click", () => {
  if (!window.confirm("Reset all learning progress on this device? This removes completed lessons, saved words, corrections, quiz scores and activity history. This cannot be undone unless you have a backup.")) return;
  try {
    progressStorageKeys.forEach(key => localStorage.removeItem(key));
    setBackupStatus("Learning progress reset. Refreshing 100NI…");
    window.location.reload();
  } catch (error) {
    setBackupStatus("The browser could not clear all saved progress. Check your browser storage settings.",true);
  }
});

// Explain whether the AI endpoint has a configured provider without exposing secrets.
async function checkAIServiceStatus() {
  const status = $("#aiServiceStatus");
  if (!AI_API_URL) { status.textContent = "AI tutor is not connected. Lessons and practice still work."; return; }
  try {
    const endpoint = new URL(AI_API_URL);
    endpoint.pathname = endpoint.pathname.endsWith("/api/learning") ? endpoint.pathname.slice(0, -"/api/learning".length) + "/api/status" : endpoint.pathname + "/status";
    const response = await fetch(endpoint.toString(), {method:"GET",cache:"no-store"});
    if (!response.ok) throw new Error("status unavailable");
    const data = await response.json();
    if (Array.isArray(data.configuredProviders) && data.configuredProviders.length) {
      status.textContent = "AI tutor ready · replies usually take 8–20 seconds · offline help if the AI is busy.";
      status.classList.remove("is-error");
    } else {
      status.textContent = "Try the AI tutor · replies usually take 8–20 seconds · offline help is available if the AI is busy.";
      status.classList.remove("is-error");
    }
  } catch {
    status.textContent = navigator.onLine ? "AI service status could not be checked. You can still try the tutor." : "AI tutor needs an internet connection. Your saved lessons still work offline.";
    status.classList.add("is-error");
  }
}
checkAIServiceStatus();

// Keep the lesson library and device-saved learning tools available offline.
if ("serviceWorker" in navigator && (location.protocol === "https:" || ["localhost", "127.0.0.1"].includes(location.hostname))) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
const networkStatus = $("#networkStatus");
function updateNetworkStatus() {
  if (!networkStatus) return;
  networkStatus.textContent = navigator.onLine ? "" : "Offline mode · lessons and saved progress still work";
  networkStatus.hidden = navigator.onLine;
}
window.addEventListener("online", updateNetworkStatus);
window.addEventListener("offline", updateNetworkStatus);
updateNetworkStatus();

// Offer installation only after the learner chooses the install button.
let deferredInstallPrompt = null;
const installAppButton = $("#installAppButton");
const installHint = $("#installHint");
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
});
installAppButton.addEventListener("click", async () => {
  const apkUrl = window.NI_CONFIG && window.NI_CONFIG.apkUrl;
  if (apkUrl) {
    installHint.textContent = "Downloading 100NI… Android may ask you to allow installing from your browser. Tap Allow, then Install.";
    const link = document.createElement("a");
    link.href = apkUrl;
    link.download = "100NI.apk";
    document.body.append(link);
    link.click();
    link.remove();
    return;
  }
  if (!deferredInstallPrompt) {
    installHint.textContent = "Android Chrome: ⋮ menu → “Add to Home screen / Install app”. iPhone Safari: Share → “Add to Home Screen”.";
    return;
  }
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  installHint.textContent = choice.outcome === "accepted" ? "100NI was added to your home screen." : "No problem. You can install 100NI later from your browser menu.";
  deferredInstallPrompt = null;
});
window.addEventListener("appinstalled", () => {
  installHint.textContent = "100NI is installed on your device. Happy learning!";
});


/* Translator audio and copy actions share the same visible status fallback. */
$("#speakTranslation").addEventListener("click", () => {
  const english=$("#englishOutput").textContent.trim();
  if(!english || english==="Your English phrase will appear here."){$("#translationStatus").textContent="Translate a sentence first.";return;}
  speak(english,$("#translationStatus"));
});
$("#copyTranslation").addEventListener("click", async () => {
  const english=$("#englishOutput").textContent.trim();
  if(!english || english==="Your English phrase will appear here."){$("#translationStatus").textContent="Translate a sentence first.";return;}
  try {
    await navigator.clipboard.writeText(english);
    $("#translationStatus").textContent="English copied. You can paste it into another app.";
  } catch {
    $("#translationStatus").textContent="Copy is unavailable in this browser. Select the English text above to copy it.";
  }
});
