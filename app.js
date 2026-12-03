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
  utterance.rate = 0.86;
  utterance.onstart = () => { speechStatus.textContent = "Listen carefully to the pronunciation…"; };
  utterance.onend = () => { speechStatus.textContent = "Your turn — try saying the sentence aloud."; };
  utterance.onerror = () => { speechStatus.textContent = "Could not play audio. Please try again."; };
  window.speechSynthesis.speak(utterance);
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
    const heard = event.results[0][0].transcript;
    $("#transcriptText").textContent = heard;
    $("#transcriptBox").hidden = false;
    speechStatus.textContent = "Practice complete. Compare what you said with the sentence above. This demo does not assign an accuracy score.";
  };
  recognition.onerror = (event) => {
    speechStatus.textContent = event.error === "not-allowed" ? "Microphone permission was blocked. Allow microphone access in your browser settings to practise." : "Speech recognition stopped. Please try again.";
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
    renderScenario(button.dataset.scenario);
  });
});
$("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#chatInput");
  const value = input.value.trim();
  if (!value) return;
  const message = document.createElement("div");
  message.className = "message user-message";
  const label = document.createElement("span"); label.className = "message-speaker"; label.textContent = "YOU";
  const p = document.createElement("p"); p.textContent = value;
  message.append(label, p);
  $("#chatMessages").append(message);
  const reply = document.createElement("div");
  reply.className = "message tutor-message";
  const replyLabel = document.createElement("span"); replyLabel.className = "message-speaker"; replyLabel.textContent = "PRACTICE TIP";
  const replyText = document.createElement("p"); replyText.textContent = "Good effort! Try reading your sentence aloud once more. For a more natural expression, keep your sentence clear and simple.";
  reply.append(replyLabel, replyText);
  $("#chatMessages").append(reply);
  $("#chatMessages").scrollTop = $("#chatMessages").scrollHeight;
  input.value = "";
});

const phraseGuide = new Map([
  ["मुझे थोड़ी मदद चाहिए।", "I need a little help."],
  ["आपसे मिलकर अच्छा लगा।", "It was nice meeting you."],
  ["आप कैसे हैं?", "How are you?"],
  ["मुझे समझ नहीं आया।", "I didn’t understand."],
  ["क्या आप धीरे बोल सकते हैं?", "Could you speak slowly?"],
  ["मुझे यह पसंद है।", "I like this."]
]);
const hindiInput = $("#hindiInput");
function translateSample(value) {
  const result = phraseGuide.get(value.trim());
  $("#englishOutput").textContent = result || "This phrase is not in the sample guide yet. Live Hindi-to-English translation can be added later.";
  $("#translationStatus").textContent = result ? "Sample translation ready. Read it aloud to practise." : "No exact sample match found.";
}
document.querySelectorAll("[data-hindi]").forEach((button) => {
  button.addEventListener("click", () => {
    hindiInput.value = button.dataset.hindi;
    translateSample(button.dataset.hindi);
  });
});
$("#copyTranslation").addEventListener("click", async () => {
  const value = $("#englishOutput").textContent;
  if (!value || value === "Your English phrase will appear here.") return;
  try {
    await navigator.clipboard.writeText(value);
    $("#translationStatus").textContent = "Copied to clipboard.";
  } catch {
    $("#translationStatus").textContent = "Clipboard access is unavailable. Select the English text to copy it.";
  }
});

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
