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
  const rateControl = $("#speechRate");
  utterance.rate = rateControl ? Number(rateControl.value) : 0.86;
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
    $("#targetText").textContent = practiceText.value.trim() || "No target sentence was entered.";
    $("#transcriptText").textContent = heard;
    $("#transcriptBox").hidden = false;
    speechStatus.textContent = "Practice complete. Compare what you said with the sentence above. This demo does not assign an accuracy score.";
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
    renderScenario(button.dataset.scenario);
  });
});
$("#tutorReset").addEventListener("click", () => {
  const selected = document.querySelector("[data-scenario].selected");
  renderScenario(selected?.dataset.scenario || "work");
  $("#chatInput").value = "";
});

function buildSentenceHelp(input) {
  const original = input.trim();
  const normalized = original.toLowerCase().replace(/[.!?]+$/g, "").replace(/\\s+/g, " ");
  const examples = [
    {
      match: /^(ok|okay),? got it(,? next time i try say this)?$/,
      natural: "Okay, got it! I'll try saying this next time.",
      explanation: "“I try say” sounds unnatural here. After “try”, use “saying”; “I’ll” makes it clear you mean the next time.",
      hindi: "ठीक है, समझ गया! अगली बार मैं इसे बोलने की कोशिश करूँगा।",
      alternative: "Got it! I'll use this next time."
    },
    {
      match: /^i want learn (.+)$/,
      natural: "I want to learn $1.",
      explanation: "Add “to” after “want”. In everyday English, we say “want to learn”.",
      hindi: "मैं $1 सीखना चाहता/चाहती हूँ।",
      alternative: "I'd like to learn $1."
    },
    {
      match: /^i am go(ing)? to (.+)$/,
      natural: "I'm going to $2.",
      explanation: "Use “am going” rather than “am go” when talking about an action happening or planned.",
      hindi: "मैं $2 जा रहा/रही हूँ।",
      alternative: "I'm on my way to $2."
    },
    {
      match: /^i don't know what (.+) mean$/,
      natural: "I don't know what $1 means.",
      explanation: "In this sentence, “mean” changes to “means” because the subject is “what”.",
      hindi: "मुझे नहीं पता कि $1 का क्या मतलब है।",
      alternative: "What does $1 mean?"
    },
    {
      match: /^can you tell me (.+)$/,
      natural: "Could you tell me $1?",
      explanation: "“Could you” sounds a little more polite and natural when asking someone for information.",
      hindi: "क्या आप मुझे $1 बता सकते हैं?",
      alternative: "Do you know $1?"
    }
  ];
  for (const item of examples) {
    if (item.match.test(normalized)) {
      return {
        natural: normalized.replace(item.match, item.natural).replace(/^./, c => c.toUpperCase()),
        hindi: item.hindi.replace(/^./, c => c),
        alternative: item.alternative.replace(/^./, c => c.toUpperCase())
      };
    }
  }
  if (/^(hi|hello|hey|thanks|thank you|good morning|good night)$/.test(normalized)) {
    return { natural: original, explanation: "This is already a natural everyday expression. No correction is needed.", hindi: "यह वाक्य बातचीत में स्वाभाविक है।", alternative: "You can use this in everyday conversation." };
  }
  return {
    natural: original,
    explanation: "I need a little more context to correct this accurately. Try writing the same thought in Hindi or adding what you want to say.",
    hindi: "आपका मतलब समझ आ रहा है, लेकिन सही सुधार के लिए थोड़ा और संदर्भ चाहिए।",
    alternative: "अगर आप यही बात हिंदी में लिखेंगे, तो मैं इसे और स्वाभाविक अंग्रेज़ी में कहने में मदद कर सकता हूँ।"
  };
}

$("#chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#chatInput");
  const value = input.value.trim();
  if (!value) return;

  const message = document.createElement("div");
  message.className = "message user-message";
  const label = document.createElement("span");
  label.className = "message-speaker";
  label.textContent = "YOU";
  const p = document.createElement("p");
  p.textContent = value;
  message.append(label, p);
  $("#chatMessages").append(message);

  const help = buildSentenceHelp(value);
  const reply = document.createElement("div");
  reply.className = "message tutor-message sentence-help";
  const replyLabel = document.createElement("span");
  replyLabel.className = "message-speaker";
  replyLabel.textContent = "SAY IT NATURALLY";
  const naturalLabel = document.createElement("small");
  naturalLabel.textContent = "A NATURAL WAY TO SAY IT";
  const naturalText = document.createElement("p");
  naturalText.className = "natural-sentence";
  naturalText.textContent = help.natural;
  const hindiText = document.createElement("small");
  hindiText.textContent = help.hindi;
  const explanationLabel = document.createElement("small");
  explanationLabel.textContent = "WHAT COULD BE IMPROVED";
  const explanationText = document.createElement("p");
  explanationText.textContent = help.explanation;
  const alternativeLabel = document.createElement("small");
  alternativeLabel.textContent = "YOU CAN ALSO SAY";
  const alternativeText = document.createElement("p");
  alternativeText.textContent = help.alternative;
  reply.append(replyLabel, naturalLabel, naturalText, hindiText, explanationLabel, explanationText, alternativeLabel, alternativeText);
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
  ["मुझे यह पसंद है।", "I like this."],
  ["आपका नाम क्या है?", "What is your name?"],
  ["मेरा नाम राहुल है।", "My name is Rahul."],
  ["मुझे अंग्रेज़ी सीखनी है।", "I want to learn English."],
  ["कृपया मेरी मदद कीजिए।", "Please help me."],
  ["यह कितने का है?", "How much is this?"],
  ["मुझे थोड़ा समय चाहिए।", "I need a little time."],
  ["मैं रास्ता भूल गया हूँ।", "I have lost my way."],
  ["क्या आप मेरी बात समझ रहे हैं?", "Do you understand what I am saying?"],
  ["मैं काम पर जा रहा हूँ।", "I am going to work."],
  ["आज मौसम अच्छा है।", "The weather is nice today."],
  ["फिर मिलते हैं।", "See you again."],
  ["माफ़ कीजिए, मुझे देर हो गई।", "Sorry, I am late."],
  ["मैं रास्ते में हूँ।", "I am on my way."],
  ["मैं आपको बाद में फ़ोन करूँगा।", "I will call you later."],
  ["मुझे थोड़ा समय दीजिए।", "Please give me a little time."],
  ["क्या आप मेरी बात दोहरा सकते हैं?", "Could you repeat what you said?"],
  ["मुझे अभी जाना होगा।", "I have to leave now."],
  ["मैं अभी व्यस्त हूँ।", "I am busy right now."],
  ["क्या आप मेरी मदद कर सकते हैं?", "Could you help me?"],
  ["मैं समझने की कोशिश कर रहा हूँ।", "I am trying to understand."],
  ["कोई बात नहीं।", "No problem."],
  ["आप सही कह रहे हैं।", "You are right."]
]);
const hindiInput = $("#hindiInput");
function normalizeHindi(value) {
  return value.toLowerCase().trim().replace(/[!?.,।]+$/u, "").replace(/[’']/g, "").replace(/\s+/g, "").replace(/mai(n)?|mein/g, "main").replace(/hu(n)?|hoon/g, "hu").replace(/kaha(n)?/g, "kaha").replace(/nahi|nahin|ni/g, "nahi");
}
const hinglishGuide = new Map([
  ["mgharjaharahu", "I'm going home."], ["maingharjaharahu", "I'm going home."],
  ["tumkahaho", "Where are you?"], ["aapkahaho", "Where are you?"],
  ["mujhebhooklagihai", "I'm hungry."], ["kalmiltehain", "See you tomorrow."],
  ["mkalofficenahiaapaunga", "I won't be able to come to the office tomorrow."],
  ["mainkalofficenahiaapaunga", "I won't be able to come to the office tomorrow."],
  ["mujhesamajhnahiaaya", "I didn't understand."], ["thodawaitkaro", "Please wait a little."],
  ["mujhegharjanahai", "I want to go home."], ["aapkyakarraheho", "What are you doing?"]
]);
function translateSample(value) {
  const cleaned = normalizeHindi(value);
  const hinglishResult = hinglishGuide.get(cleaned);
  const match = [...phraseGuide.entries()].find(([hindi]) => normalizeHindi(hindi) === cleaned);
  const result = hinglishResult || match?.[1];
  $("#englishOutput").textContent = result || (value.trim()
    ? "This sentence is not in the sample guide yet. Try one of the example phrases below."
    : "Your English phrase will appear here.");
  $("#translationStatus").textContent = result
    ? (hinglishResult ? "Hinglish sample matched. Read the natural English sentence aloud." : "Sample translation ready. Read it aloud to practise.")
    : (value.trim() ? "No sample match found yet. This version supports selected Hindi and Hinglish phrases, not every free-text sentence." : "Try one of the example phrases to see a sample translation.");
}
hindiInput.addEventListener("input", () => translateSample(hindiInput.value));
document.querySelectorAll("[data-hindi]").forEach((button) => {
  button.addEventListener("click", () => {
    hindiInput.value = button.dataset.hindi;
    translateSample(button.dataset.hindi);
  });
});
$("#speakTranslation").addEventListener("click", () => {
  const value = $("#englishOutput").textContent;
  if (!value || value === "Your English phrase will appear here." || value.startsWith("This sentence is not in the sample guide")) {
    $("#translationStatus").textContent = "Choose a sample phrase before listening.";
    return;
  }
  speak(value);
});

$("#copyTranslation").addEventListener("click", async () => {
  const value = $("#englishOutput").textContent;
  if (!value || value === "Your English phrase will appear here." || value.startsWith("This sentence is not in the sample guide")) {
    $("#translationStatus").textContent = "There is no sample translation to copy yet.";
    return;
  }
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
