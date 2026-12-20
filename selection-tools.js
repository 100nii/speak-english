/* 100NI selection tools (Yogesh 2026-12-20): select any word or sentence
   anywhere on the site and get Meaning / Save word / Ask AI / Listen.
   Shared by the main app and the topics/*.html pages.
   Note: Android Chrome still shows its own Copy / Web search menu — that
   cannot be removed from a web page. Our bar sits at the bottom, above
   the bottom navigation, so both stay usable at the same time.
   English-first UI; Hindi only for the meaning itself. */
(function (root) {
  "use strict";

  /* ---------- Pure helpers (also unit-tested from scripts/check.js) ---------- */

  var CONTRACTIONS = {
    "didn't": "नहीं किया / नहीं हुआ (did not)", "don't": "नहीं (do not)",
    "doesn't": "नहीं (does not)", "can't": "नहीं सकता (cannot)",
    "couldn't": "नहीं सका (could not)", "won't": "नहीं करेगा (will not)",
    "isn't": "नहीं है (is not)", "aren't": "नहीं हैं (are not)",
    "wasn't": "नहीं था (was not)", "weren't": "नहीं थे (were not)",
    "haven't": "नहीं किया है (have not)", "hasn't": "नहीं किया है (has not)",
    "hadn't": "नहीं किया था (had not)", "wouldn't": "नहीं करता (would not)",
    "shouldn't": "नहीं चाहिए (should not)", "i'm": "मैं हूँ (I am)",
    "you're": "तुम हो (you are)", "we're": "हम हैं (we are)",
    "they're": "वे हैं (they are)", "it's": "यह है (it is)",
    "that's": "वह है (that is)", "there's": "वहाँ है (there is)",
    "what's": "क्या है (what is)", "i'll": "मैं करूँगा (I will)",
    "i've": "मैंने किया है (I have)", "let's": "चलो (let us)"
  };

  var EXTRA_DICT = {
    although: "हालाँकि", because: "क्योंकि", however: "हालाँकि / लेकिन",
    therefore: "इसलिए", experience: "अनुभव", opportunity: "अवसर",
    responsible: "ज़िम्मेदार", suggestion: "सुझाव", feedback: "राय / प्रतिक्रिया",
    schedule: "समय-सारणी", appointment: "मुलाकात का तय समय",
    comfortable: "आरामदायक", confident: "आत्मविश्वासी", necessary: "ज़रूरी",
    important: "महत्वपूर्ण", difficult: "मुश्किल", immediately: "तुरंत",
    recently: "हाल ही में", especially: "ख़ास तौर पर", probably: "शायद",
    certainly: "ज़रूर", finally: "आख़िरकार", suddenly: "अचानक",
    together: "साथ में", practice: "अभ्यास", practise: "अभ्यास करना",
    grammar: "व्याकरण", sentence: "वाक्य", meaning: "अर्थ / मतलब",
    question: "सवाल", answer: "जवाब", mistake: "गलती", correct: "सही",
    wrong: "गलत", improve: "सुधारना", remember: "याद रखना",
    forget: "भूलना", understand: "समझना", explain: "समझाना",
    repeat: "दोहराना", listen: "सुनना", speak: "बोलना", learn: "सीखना",
    teach: "सिखाना", journey: "यात्रा", neighbour: "पड़ोसी",
    grocery: "किराना", customer: "ग्राहक", delivery: "डिलीवरी",
    meeting: "बैठक", interview: "साक्षात्कार", village: "गाँव",
    traffic: "ट्रैफ़िक", weather: "मौसम", tomorrow: "कल (आने वाला)",
    yesterday: "कल (बीता हुआ)", understand2: "", please: "कृपया",
    help: "मदद", check: "जाँच करना", way: "रास्ता / तरीका",
    sounds: "लगता है (आवाज़)", good: "अच्छा", home: "घर",
    work: "काम", time: "समय", day: "दिन", people: "लोग"
  };
  delete EXTRA_DICT.understand2;

  var PRONUNCIATION = {
    "didn't": "/ˈdɪdnt/", "don't": "/doʊnt/", "can't": "/kænt/",
    "confident": "/ˈkɒnfɪdənt/", "comfortable": "/ˈkʌmftəbəl/",
    "schedule": "/ˈskedʒuːl/", "necessary": "/ˈnesəseri/"
  };

  function cleanSelection(text) {
    return String(text || "")
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
  }

  function isSingleWord(text) {
    return /^[A-Za-z][A-Za-z'-]*$/.test(cleanSelection(text));
  }

  function hasHindi(text) {
    return /[\u0900-\u097F]/.test(String(text || ""));
  }

  function wordKey(text) {
    return cleanSelection(text).toLowerCase().replace(/^[^a-z']+|[^a-z']+$/g, "");
  }

  /* Offline Hindi meaning for one word: contractions, the built-in
     dictionary, the site vocabulary deck, and simple word forms
     (learning -> learn, improved -> improve, sentences -> sentence). */
  function lookupMeaning(text, extraDict) {
    var key = wordKey(text);
    if (!key) return null;
    var dict = {};
    Object.keys(CONTRACTIONS).forEach(function (k) { dict[k] = CONTRACTIONS[k]; });
    Object.keys(EXTRA_DICT).forEach(function (k) { dict[k] = EXTRA_DICT[k]; });
    if (extraDict) Object.keys(extraDict).forEach(function (k) {
      if (!dict[k]) dict[k] = extraDict[k];
    });
    if (dict[key]) return { word: key, hindi: dict[key], pronunciation: PRONUNCIATION[key] || "" };
    var forms = [key.replace(/ing$/, ""), key.replace(/ing$/, "e"),
      key.replace(/ed$/, ""), key.replace(/ed$/, "e"),
      key.replace(/ies$/, "y"), key.replace(/es$/, ""), key.replace(/s$/, "")];
    for (var i = 0; i < forms.length; i += 1) {
      if (forms[i] && forms[i] !== key && dict[forms[i]]) {
        return { word: key, hindi: dict[forms[i]], pronunciation: PRONUNCIATION[key] || "" };
      }
    }
    return null;
  }

  function askQuestion(text) {
    var clean = cleanSelection(text);
    return "What does \"" + clean + "\" mean? Explain in simple English with the Hindi meaning.";
  }

  /* Build the vocabulary-book entry in the existing format
     ({word, meaning, review:{due, interval, repetitions, lastReviewed}}).
     Returns null when the word/phrase is already saved (dedupe). */
  function buildVocabEntry(list, word, meaning, todayKey) {
    var cleanWord = cleanSelection(word);
    var cleanMeaning = String(meaning || "").trim() || "Ask the tutor for the meaning";
    if (!cleanWord) return null;
    var exists = (Array.isArray(list) ? list : []).some(function (item) {
      return item && typeof item.word === "string" &&
        item.word.toLowerCase() === cleanWord.toLowerCase();
    });
    if (exists) return null;
    return {
      word: cleanWord,
      meaning: cleanMeaning,
      review: { due: todayKey, interval: 0, repetitions: 0, lastReviewed: null }
    };
  }

  var api = {
    cleanSelection: cleanSelection,
    isSingleWord: isSingleWord,
    hasHindi: hasHindi,
    lookupMeaning: lookupMeaning,
    askQuestion: askQuestion,
    buildVocabEntry: buildVocabEntry
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (!root || !root.document) return;
  root.NI_SELECTION = api;

  /* ---------- Browser UI ---------- */
  var document = root.document;

  function vocabDict() {
    var dict = {};
    (root.NI_VOCAB || []).forEach(function (pair) {
      if (pair && pair[0] && !dict[pair[0]]) dict[pair[0]] = pair[1];
    });
    return dict;
  }

  var style = document.createElement("style");
  style.textContent =
    "#niSelectBar{position:fixed;left:10px;right:10px;bottom:calc(86px + env(safe-area-inset-bottom));z-index:130;display:none;gap:6px;align-items:center;background:#123a56;color:#fff;border-radius:16px;padding:8px;box-shadow:0 14px 36px rgba(10,40,66,.4);max-width:560px;margin:0 auto}" +
    "#niSelectBar.open{display:flex}" +
    "#niSelectBar .ni-sel-text{flex:1 1 auto;min-width:0;font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px}" +
    "#niSelectBar button{flex:0 0 auto;border:0;border-radius:11px;padding:10px 9px;background:rgba(255,255,255,.14);color:#fff;font-weight:800;font-size:12.5px;cursor:pointer;min-height:42px}" +
    "#niSelectBar button.primary{background:#2299df}" +
    "#niSelectBar button:active{transform:scale(.97)}" +
    "#niSelectSheet{position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:131;background:#fff;border:1px solid #dcebf5;border-radius:18px;box-shadow:0 18px 44px rgba(16,42,63,.3);padding:16px;display:none;max-width:560px;margin:0 auto}" +
    "#niSelectSheet.open{display:block}" +
    "#niSelectSheet .ni-sel-title{font-size:19px;font-weight:800;color:#123a56;overflow-wrap:anywhere}" +
    "#niSelectSheet .ni-sel-pron{color:#6b87a0;font-size:13px;margin-left:8px;font-weight:600}" +
    "#niSelectSheet .ni-sel-hindi{font-size:17px;line-height:1.6;margin:8px 0 4px;color:#1d4e6e;overflow-wrap:anywhere}" +
    "#niSelectSheet .ni-sel-note{font-size:13px;line-height:1.6;color:#4c6a82;margin:6px 0}" +
    "#niSelectSheet .ni-sel-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}" +
    "#niSelectSheet .ni-sel-row button{border:1px solid #cfe4f2;background:#eef6fc;color:#0b5d8f;border-radius:12px;padding:10px 13px;font-weight:800;font-size:13px;cursor:pointer;min-height:42px}" +
    "#niSelectSheet .ni-sel-row button.primary{background:#2299df;border-color:#2299df;color:#fff}" +
    "#niSelectSheet .ni-sel-row button:disabled{opacity:.6}" +
    "#niSelectToast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:132;background:#123a56;color:#fff;border-radius:999px;padding:11px 18px;font-size:13px;font-weight:800;box-shadow:0 12px 30px rgba(10,40,66,.35);display:none;max-width:92vw;text-align:center}" +
    "#niSelectToast.open{display:block}";
  document.head.append(style);

  var bar = document.createElement("div");
  bar.id = "niSelectBar";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Selected text options");
  bar.innerHTML =
    '<span class="ni-sel-text"></span>' +
    '<button type="button" data-sel="meaning" class="primary">Meaning</button>' +
    '<button type="button" data-sel="save">＋ Save word</button>' +
    '<button type="button" data-sel="ask">Ask AI</button>' +
    '<button type="button" data-sel="listen" aria-label="Listen">🔊</button>' +
    '<button type="button" data-sel="close" aria-label="Close">✕</button>';

  var sheet = document.createElement("div");
  sheet.id = "niSelectSheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Meaning of selected text");

  var toast = document.createElement("div");
  toast.id = "niSelectToast";
  toast.setAttribute("role", "status");

  function mount() {
    if (!document.body) return;
    document.body.append(bar, sheet, toast);
  }
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);

  var selectedText = "";
  var meaningCache = {};   // clean text -> {hindi, note}
  var toastTimer = null;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("open"); }, 2600);
  }

  function hideBar() { bar.classList.remove("open"); }
  function hideSheet() { sheet.classList.remove("open"); }

  function todayKey() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  /* Save into the existing vocabulary book. On the main app the app's own
     saveVocabularyWord keeps its in-memory list + review UI in sync; on
     topic pages we write the same localStorage format directly. */
  function saveSelected(text, meaning) {
    var clean = cleanSelection(text);
    if (!clean) return;
    var hindi = meaning || (meaningCache[clean] && meaningCache[clean].hindi) || "";
    if (!hindi && isSingleWord(clean)) {
      var found = lookupMeaning(clean, vocabDict());
      if (found) hindi = found.hindi;
    }
    if (typeof root.saveVocabularyWord === "function") {
      var saved = root.saveVocabularyWord(clean, hindi || "Ask the tutor for the meaning");
      showToast(saved ? "✓ Saved to your Vocabulary book" : "Already in your Vocabulary book");
      return;
    }
    try {
      var list = JSON.parse(root.localStorage.getItem("100ni-vocabulary") || "[]");
      if (!Array.isArray(list)) list = [];
      var entry = buildVocabEntry(list, clean, hindi, todayKey());
      if (!entry) { showToast("Already in your Vocabulary book"); return; }
      list.unshift(entry);
      root.localStorage.setItem("100ni-vocabulary", JSON.stringify(list));
      showToast("✓ Saved to your Vocabulary book");
    } catch (e) {
      showToast("Could not save here. Open the main page and try again.");
    }
  }

  function speakSelected(text, statusEl) {
    var clean = cleanSelection(text);
    if (!clean) return;
    if (hasHindi(clean) && typeof root.speakHindi === "function") {
      root.speakHindi(clean, statusEl);
      return;
    }
    if (!hasHindi(clean) && typeof root.speak === "function") {
      root.speak(clean, statusEl);
      return;
    }
    // Topic pages: natural device voice first, same voice choice as app.
    var speechApi = root.speechSynthesis;
    if (!speechApi || typeof SpeechSynthesisUtterance === "undefined") {
      showToast("Audio is not available in this browser.");
      return;
    }
    speechApi.cancel();
    var utterance = new SpeechSynthesisUtterance(clean);
    var hindi = hasHindi(clean);
    utterance.lang = hindi ? "hi-IN" : "en-IN";
    utterance.rate = 0.9;
    var voices = typeof speechApi.getVoices === "function" ? speechApi.getVoices() : [];
    var pick = typeof root.NI_PICK_BEST_VOICE === "function"
      ? root.NI_PICK_BEST_VOICE(voices, hindi ? /^hi(-|_)/i : /^en(-|_)/i,
          hindi ? ["hi-IN"] : ["en-IN", "en-GB", "en-US", "en-AU"])
      : null;
    if (pick) { utterance.voice = pick; utterance.lang = pick.lang; }
    speechApi.speak(utterance);
  }

  function askAI(text) {
    var question = askQuestion(text);
    hideBar(); hideSheet();
    var input = document.querySelector("#chatInput");
    var form = document.querySelector("#chatForm");
    if (input && form && typeof root.NI_OPEN_CHAT === "function") {
      root.NI_OPEN_CHAT();
      input.value = question;
      // Auto-send through the existing path (cache + cooldown inside).
      // If a reply is already loading, leave it ready to send instead.
      var sendButton = form.querySelector("button[type=submit]");
      if (!sendButton || !sendButton.disabled) {
        setTimeout(function () { form.requestSubmit(); }, 120);
      }
      return;
    }
    // Topic page: go to the main app, which opens the chat and sends.
    root.location.href = "../index.html?tab=practice&ask=" + encodeURIComponent(question);
  }

  function aiMeaning(text) {
    var question = askQuestion(text);
    if (typeof root.callLearningAPI === "function") {
      return root.callLearningAPI("tutor", question,
        { scenario: "daily", history: [], lessonContext: "" });
    }
    var url = root.NI_CONFIG && root.NI_CONFIG.apiUrl;
    if (!url) return Promise.reject(new Error("AI not connected"));
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "tutor", input: question, scenario: "daily", history: [], lessonContext: "" })
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (!response.ok) throw new Error("AI busy");
        return data.result;
      });
    });
  }

  function renderSheet(text, hindi, note, pronunciation) {
    sheet.innerHTML = "";
    var title = document.createElement("span");
    title.className = "ni-sel-title";
    title.textContent = text;
    sheet.append(title);
    if (pronunciation) {
      var pron = document.createElement("span");
      pron.className = "ni-sel-pron";
      pron.textContent = pronunciation;
      sheet.append(pron);
    }
    var hindiEl = document.createElement("p");
    hindiEl.className = "ni-sel-hindi";
    hindiEl.textContent = hindi || "";
    sheet.append(hindiEl);
    if (note) {
      var noteEl = document.createElement("p");
      noteEl.className = "ni-sel-note";
      noteEl.textContent = note;
      sheet.append(noteEl);
    }
    var status = document.createElement("p");
    status.className = "ni-sel-note";
    status.setAttribute("role", "status");
    var row = document.createElement("div");
    row.className = "ni-sel-row";
    var mk = function (label, fn, primary) {
      var b = document.createElement("button");
      b.type = "button";
      if (primary) b.className = "primary";
      b.textContent = label;
      b.addEventListener("click", fn);
      return b;
    };
    row.append(
      mk("🔊 Listen", function () { speakSelected(text, status); }, true),
      mk(isSingleWord(text) ? "＋ Save this word" : "＋ Save this phrase", function (e) {
        saveSelected(text, hindi);
        e.target.textContent = "✓ Saved";
        e.target.disabled = true;
      }),
      mk("Ask AI about this", function () { askAI(text); }),
      mk("Close ✕", hideSheet)
    );
    sheet.append(row, status);
    sheet.classList.add("open");
  }


  /* Lazy 10,000-word deck lookup: fetch only the selected word's letter
     file (data/lookup-<letter>.json, ~4-58 KB) on a dictionary miss.
     Works from the main app and from topics/ pages. */
  var lookupCache = {};
  function deckLookup(word) {
    var key = wordKey(word);
    var letter = key.charAt(0);
    if (!/^[a-z]$/.test(letter)) return Promise.resolve(null);
    if (!lookupCache[letter]) {
      var base = /\/topics\//.test(root.location.pathname) ? "../data/" : "data/";
      lookupCache[letter] = fetch(base + "lookup-" + letter + ".json")
        .then(function (r) { return r.ok ? r.json() : {}; })
        .catch(function () { return {}; });
    }
    return lookupCache[letter].then(function (map) {
      var forms = [key, key.replace(/ing$/, ""), key.replace(/ing$/, "e"),
        key.replace(/ed$/, ""), key.replace(/ed$/, "e"),
        key.replace(/ies$/, "y"), key.replace(/es$/, ""), key.replace(/s$/, "")];
      for (var i = 0; i < forms.length; i += 1) {
        if (forms[i] && map[forms[i]]) {
          return { word: key, hindi: map[forms[i]][0], note: map[forms[i]][1] || "" };
        }
      }
      return null;
    });
  }

  function showMeaning(text) {
    var clean = cleanSelection(text);
    if (!clean) return;
    if (meaningCache[clean]) {
      renderSheet(clean, meaningCache[clean].hindi, meaningCache[clean].note,
        meaningCache[clean].pronunciation);
      return;
    }
    if (isSingleWord(clean)) {
      var found = lookupMeaning(clean, vocabDict());
      if (found) {
        meaningCache[clean] = { hindi: found.hindi, note: "", pronunciation: found.pronunciation };
        renderSheet(clean, found.hindi, "", found.pronunciation);
        return;
      }
    }
    if (!isSingleWord(clean) && root.LanguageEngine &&
        typeof root.LanguageEngine.buildSentenceHelp === "function") {
      var help = root.LanguageEngine.buildSentenceHelp(clean);
      if (help && help.source !== "unknown" && help.hindi && help.hindi !== clean) {
        meaningCache[clean] = { hindi: help.hindi, note: help.explanation || "", pronunciation: "" };
        renderSheet(clean, help.hindi, help.explanation || "", "");
        return;
      }
    }
    renderSheet(clean, "Finding the Hindi meaning…", "", "");
    (isSingleWord(clean) ? deckLookup(clean) : Promise.resolve(null)).then(function (deckHit) {
      if (deckHit) {
        meaningCache[clean] = { hindi: deckHit.hindi, note: deckHit.note, pronunciation: "" };
        renderSheet(clean, deckHit.hindi, deckHit.note, "");
        return null;
      }
      return aiMeaning(clean);
    }).then(function (result) {
      if (!result) return;
      var hindi = (result && result.hindi) || "";
      var note = "";
      if (result && result.explanation) {
        note = typeof root.NI_ENGLISH_EXPLANATION === "function"
          ? root.NI_ENGLISH_EXPLANATION(result.explanation) : result.explanation;
      }
      if (!hindi) {
        renderSheet(clean, "",
          "The AI tutor is busy right now. Tap Ask AI and try again in a little while.", "");
        return;
      }
      meaningCache[clean] = { hindi: hindi, note: note, pronunciation: "" };
      renderSheet(clean, hindi, note, "");
    }).catch(function () {
      renderSheet(clean, "",
        "The AI tutor is busy right now. Tap Ask AI and try again in a little while.", "");
    });
  }

  bar.addEventListener("click", function (event) {
    var button = event.target.closest("button[data-sel]");
    if (!button || !selectedText) return;
    var action = button.dataset.sel;
    if (action === "meaning") showMeaning(selectedText);
    else if (action === "save") saveSelected(selectedText);
    else if (action === "ask") askAI(selectedText);
    else if (action === "listen") speakSelected(selectedText);
    else if (action === "close") { hideBar(); hideSheet(); }
  });
  // Keep the selection alive while tapping our bar.
  bar.addEventListener("mousedown", function (event) { event.preventDefault(); });
  sheet.addEventListener("mousedown", function (event) {
    if (!event.target.closest("button")) event.preventDefault();
  });

  function selectionIsUsable(selection) {
    if (!selection || selection.isCollapsed || !selection.rangeCount) return "";
    var text = cleanSelection(selection.toString());
    if (!text || !/[A-Za-z\u0900-\u097F]/.test(text)) return "";
    var node = selection.anchorNode;
    var el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el) return "";
    // Never interfere with typing, quiz answers, hard-word taps or our UI.
    if (el.closest("input, textarea, select, [contenteditable], button, " +
        "#niSelectBar, #niSelectSheet, #niSelectToast, #niWordPopup, .ni-hard-word")) {
      return "";
    }
    return text;
  }

  var selectTimer = null;
  function checkSelection() {
    var text = selectionIsUsable(root.getSelection && root.getSelection());
    if (!text) { hideBar(); return; }
    selectedText = text;
    bar.querySelector(".ni-sel-text").textContent = "“" + text + "”";
    bar.classList.add("open");
  }
  document.addEventListener("selectionchange", function () {
    clearTimeout(selectTimer);
    selectTimer = setTimeout(checkSelection, 250);
  });
  document.addEventListener("mouseup", function () {
    clearTimeout(selectTimer);
    selectTimer = setTimeout(checkSelection, 60);
  });
  document.addEventListener("touchend", function () {
    clearTimeout(selectTimer);
    selectTimer = setTimeout(checkSelection, 350);
  }, { passive: true });
  document.addEventListener("keyup", function () {
    clearTimeout(selectTimer);
    selectTimer = setTimeout(checkSelection, 120);
  });
  // Tap elsewhere / scroll away hides the sheet (bar follows selection).
  document.addEventListener("pointerdown", function (event) {
    if (!event.target.closest("#niSelectBar, #niSelectSheet")) hideSheet();
  });
  root.addEventListener("scroll", function () {
    if (sheet.classList.contains("open")) hideSheet();
  }, { passive: true });

  /* Arriving from a topic page Ask AI: open the full-screen chat and
     send the question through the normal path. */
  function handleAskParam() {
    try {
      var params = new URLSearchParams(root.location.search);
      var ask = params.get("ask");
      if (!ask) return;
      var input = document.querySelector("#chatInput");
      var form = document.querySelector("#chatForm");
      if (!input || !form || typeof root.NI_OPEN_CHAT !== "function") return;
      params.delete("ask");
      var query = params.toString();
      root.history.replaceState(null, "",
        root.location.pathname + (query ? "?" + query : "") + root.location.hash);
      setTimeout(function () {
        root.NI_OPEN_CHAT();
        input.value = ask.slice(0, 240);
        form.requestSubmit();
      }, 500);
    } catch (e) { /* never break the page for a deep link */ }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", handleAskParam);
  } else handleAskParam();

  root.NI_SELECTION_UI = {
    checkSelection: checkSelection,
    showMeaning: showMeaning,
    saveSelected: saveSelected,
    askAI: askAI,
    speakSelected: speakSelected
  };
})(typeof window !== "undefined" ? window : null);
