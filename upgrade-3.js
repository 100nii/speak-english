/* 100NI completion layer — original content written for Hindi/Hinglish speakers.
   Adds: 60-day speaking path, big grammar lessons, fresh sentence deck,
   level-wise quizzes, vocabulary spaced repetition, Hindi voice, Next buttons.
   Existing progress keys are untouched; new keys are additive. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Hindi voice (English voice lives in app.js speak()) ---------- */
  function speakHindi(text, statusEl) {
    const clean = String(text || "").trim();
    if (!clean) return;
    const api = window.speechSynthesis;
    if (!api || typeof SpeechSynthesisUtterance === "undefined") {
      if (statusEl) statusEl.textContent = "Hindi voice is not available on this phone. The meaning is written above: " + clean;
      return;
    }
    api.cancel();
    const play = () => {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "hi-IN"; u.rate = 0.92; u.pitch = 1;
      const voices = typeof api.getVoices === "function" ? api.getVoices() : [];
      const hindi = typeof window.NI_PICK_BEST_VOICE === "function"
        ? window.NI_PICK_BEST_VOICE(voices, /^hi(-|_)/i, ["hi-IN"])
        : voices.find((v) => /^hi(-|_)/i.test(v.lang));
      if (hindi) { u.voice = hindi; u.lang = hindi.lang; }
      u.onstart = () => { if (statusEl) statusEl.textContent = "Playing the Hindi meaning…"; };
      u.onend = () => { if (statusEl) statusEl.textContent = "Done. Now say the English sentence aloud."; };
      u.onerror = () => { if (statusEl) statusEl.textContent = "Hindi voice could not play. Read the meaning: " + clean; };
      api.speak(u);
      window.setTimeout(() => {
        if (statusEl && statusEl.textContent.startsWith("Loading Hindi voice") && !api.speaking && !api.pending)
          statusEl.textContent = "Hindi voice could not play. Read the meaning: " + clean;
      }, 2500);
    };
    if (statusEl) statusEl.textContent = "Loading Hindi voice…";
    const voices = typeof api.getVoices === "function" ? api.getVoices() : [];
    if (!voices.length && typeof api.addEventListener === "function") {
      let done = false; const once = () => { if (!done) { done = true; play(); } };
      api.addEventListener("voiceschanged", once, { once: true });
      window.setTimeout(once, 800);
    } else play();
  }
  window.speakHindi = speakHindi;
  const speakEn = (text, statusEl) => { if (typeof window.speak === "function") window.speak(text, statusEl || undefined); };
  const goTo = (id) => { const t = document.getElementById(id); if (t && typeof window.navigateToTarget === "function") window.navigateToTarget(t); };
  const activity = (type, label) => { try { window.recordLearningActivity?.(type, label); } catch {} };

  /* ---------- Sentence bank: 6 levels, progressive ---------- */
  const SENTENCES = [
    // Level 1 — first words
    [["I am happy.", "मैं खुश हूँ।"], ["This is my home.", "यह मेरा घर है।"], ["I need water.", "मुझे पानी चाहिए।"], ["She is my sister.", "वह मेरी बहन है।"], ["We are friends.", "हम दोस्त हैं।"], ["I like tea.", "मुझे चाय पसंद है।"], ["He is a teacher.", "वह एक शिक्षक है।"], ["I live in India.", "मैं भारत में रहता हूँ।"], ["This book is good.", "यह किताब अच्छी है।"], ["I am ready.", "मैं तैयार हूँ।"], ["You are right.", "आप सही हैं।"], ["I understand.", "मैं समझ गया।"], ["Please help me.", "कृपया मेरी मदद कीजिए।"], ["Thank you very much.", "आपका बहुत धन्यवाद।"]],
    // Level 2 — daily routine
    [["I wake up early every day.", "मैं रोज़ जल्दी उठता हूँ।"], ["She goes to work by bus.", "वह बस से काम पर जाती है।"], ["We eat dinner together.", "हम साथ में रात का खाना खाते हैं।"], ["He speaks English slowly.", "वह धीरे-धीरे अंग्रेज़ी बोलता है।"], ["I drink tea in the morning.", "मैं सुबह चाय पीता हूँ।"], ["They play cricket on Sunday.", "वे रविवार को क्रिकेट खेलते हैं।"], ["My father works in a shop.", "मेरे पिता एक दुकान में काम करते हैं।"], ["I study English every evening.", "मैं हर शाम अंग्रेज़ी पढ़ता हूँ।"], ["She cooks very well.", "वह बहुत अच्छा खाना बनाती है।"], ["We watch the news at night.", "हम रात को समाचार देखते हैं।"], ["I take a walk after dinner.", "मैं रात के खाने के बाद टहलता हूँ।"], ["He reads the newspaper daily.", "वह रोज़ अख़बार पढ़ता है।"], ["I brush my teeth twice a day.", "मैं दिन में दो बार दाँत साफ़ करता हूँ।"], ["She calls her mother every day.", "वह रोज़ अपनी माँ को फ़ोन करती है।"]],
    // Level 3 — past and future
    [["I went to the market yesterday.", "मैं कल बाज़ार गया था।"], ["She called me last night.", "उसने कल रात मुझे फ़ोन किया।"], ["We will travel next month.", "हम अगले महीने यात्रा करेंगे।"], ["He finished his work early.", "उसने अपना काम जल्दी खत्म किया।"], ["I will help you tomorrow.", "मैं कल आपकी मदद करूँगा।"], ["They bought a new house.", "उन्होंने एक नया घर खरीदा।"], ["I did not sleep well.", "मैं अच्छी तरह नहीं सो पाया।"], ["She will come at seven.", "वह सात बजे आएगी।"], ["We watched a good film.", "हमने एक अच्छी फ़िल्म देखी।"], ["I am going to start a new job.", "मैं नई नौकरी शुरू करने वाला हूँ।"], ["He lost his keys.", "उसकी चाबियाँ खो गईं।"], ["I will call you later.", "मैं आपको बाद में फ़ोन करूँगा।"], ["She cooked dinner for everyone.", "उसने सबके लिए खाना बनाया।"], ["We are going to visit our village.", "हम अपने गाँव जाने वाले हैं।"]],
    // Level 4 — questions and requests
    [["Could you please repeat that?", "क्या आप कृपया उसे दोहरा सकते हैं?"], ["Where is the nearest station?", "सबसे नज़दीकी स्टेशन कहाँ है?"], ["How much does this cost?", "यह कितने का है?"], ["Can I pay by card?", "क्या मैं कार्ड से भुगतान कर सकता हूँ?"], ["What time does the shop close?", "दुकान कितने बजे बंद होती है?"], ["Would you like some tea?", "क्या आप चाय लेंगे?"], ["Could you speak a little slower?", "क्या आप थोड़ा धीरे बोल सकते हैं?"], ["Do you have this in a smaller size?", "क्या यह छोटे साइज़ में है?"], ["When will the bus arrive?", "बस कब आएगी?"], ["Can you show me the way?", "क्या आप मुझे रास्ता दिखा सकते हैं?"], ["Is this seat free?", "क्या यह सीट खाली है?"], ["How long will it take?", "इसमें कितना समय लगेगा?"], ["May I come in?", "क्या मैं अंदर आ सकता हूँ?"], ["Could you help me with this form?", "क्या आप इस फ़ॉर्म में मेरी मदद कर सकते हैं?"]],
    // Level 5 — work and polite English
    [["I have two years of experience.", "मुझे दो साल का अनुभव है।"], ["I am looking for a better opportunity.", "मैं एक बेहतर अवसर ढूँढ रहा हूँ।"], ["Could we reschedule the meeting?", "क्या हम मीटिंग का समय बदल सकते हैं?"], ["I will finish this report by Friday.", "मैं यह रिपोर्ट शुक्रवार तक पूरी कर दूँगा।"], ["Please let me know if you need anything.", "अगर आपको कुछ चाहिए तो कृपया मुझे बताइए।"], ["I agree with your suggestion.", "मैं आपके सुझाव से सहमत हूँ।"], ["We need to solve this problem today.", "हमें यह समस्या आज ही सुलझानी है।"], ["She is responsible for this project.", "वह इस प्रोजेक्ट की ज़िम्मेदार है।"], ["I would like to apply for this job.", "मैं इस नौकरी के लिए आवेदन करना चाहता हूँ।"], ["Thank you for your time and support.", "आपके समय और सहयोग के लिए धन्यवाद।"], ["I can work under pressure.", "मैं दबाव में काम कर सकता हूँ।"], ["Let us discuss this in detail.", "चलिए इस पर विस्तार से बात करते हैं।"], ["I have already sent the email.", "मैं ईमेल पहले ही भेज चुका हूँ।"], ["Your feedback is very helpful.", "आपकी राय बहुत मददगार है।"]],
    // Level 6 — natural, longer sentences
    [["Although it was raining, we decided to go out.", "बारिश हो रही थी, फिर भी हमने बाहर जाने का फैसला किया।"], ["If you practise every day, you will speak confidently.", "अगर आप रोज़ अभ्यास करेंगे, तो आत्मविश्वास से बोलेंगे।"], ["I have been learning English for six months.", "मैं छह महीने से अंग्रेज़ी सीख रहा हूँ।"], ["The more you speak, the easier it becomes.", "जितना ज़्यादा बोलोगे, उतना आसान होगा।"], ["He was tired because he had worked all day.", "वह थका हुआ था क्योंकि उसने पूरे दिन काम किया था।"], ["I wish I had started earlier.", "काश मैंने पहले शुरुआत की होती।"], ["She speaks so clearly that everyone understands her.", "वह इतनी साफ़ बोलती है कि सब उसे समझ जाते हैं।"], ["We should leave early to avoid the traffic.", "ट्रैफ़िक से बचने के लिए हमें जल्दी निकलना चाहिए।"], ["Learning a language takes time, but it is worth it.", "भाषा सीखने में समय लगता है, लेकिन यह फायदेमंद है।"], ["I am used to waking up early now.", "अब मुझे जल्दी उठने की आदत हो गई है।"], ["By the time we reached home, it was dark.", "जब तक हम घर पहुँचे, अँधेरा हो चुका था।"], ["He asked me whether I was ready.", "उसने मुझसे पूछा कि क्या मैं तैयार हूँ।"], ["You will improve as long as you keep trying.", "जब तक आप कोशिश करते रहेंगे, आप बेहतर होते रहेंगे।"], ["It is important to learn from your mistakes.", "अपनी गलतियों से सीखना ज़रूरी है।"]]
    ,
    // Level 7 — very hard
    [["Had I known about the delay, I would have left earlier.", "अगर मुझे देरी के बारे में पता होता, तो मैं पहले निकल जाता।"], ["The report, which was submitted yesterday, needs several corrections.", "वह रिपोर्ट, जो कल जमा की गई थी, उसमें कई सुधार चाहिए।"], ["Not only did she finish the project, but she also helped her team.", "उसने न केवल प्रोजेक्ट पूरा किया, बल्कि अपनी टीम की मदद भी की।"], ["Unless the weather improves, the flight will be cancelled.", "जब तक मौसम नहीं सुधरता, उड़ान रद्द रहेगी।"], ["He denied having taken the money.", "उसने पैसे लेने से इनकार किया।"], ["The harder you work, the luckier you get.", "जितनी मेहनत करोगे, उतनी किस्मत साथ देगी।"], ["I would rather stay home than go out in this rain.", "मैं इस बारिश में बाहर जाने के बजाय घर रहना पसंद करूँगा।"], ["She is believed to be the best candidate for the job.", "माना जाता है कि वह इस नौकरी के लिए सबसे अच्छी उम्मीदवार है।"], ["No sooner had we arrived than it started raining.", "हम पहुँचे ही थे कि बारिश शुरू हो गई।"], ["What matters most is consistency, not speed.", "सबसे ज़रूरी निरंतरता है, गति नहीं।"], ["He speaks English as if he had lived abroad for years.", "वह ऐसे अंग्रेज़ी बोलता है जैसे वर्षों विदेश में रहा हो।"], ["The decision was made without consulting the team.", "टीम से सलाह लिए बिना फैसला लिया गया।"], ["Rarely do we get such a good opportunity.", "ऐसा अच्छा अवसर हमें शायद ही मिलता है।"], ["It is high time we changed our habits.", "अब समय आ गया है कि हम अपनी आदतें बदलें।"]],
    // Level 8 — expert / genuinely hard
    [["Were it not for your support, I would not have succeeded.", "अगर आपका सहयोग न होता, तो मैं सफल नहीं होता।"], ["The proposal was rejected on the grounds that it was too expensive.", "प्रस्ताव इस आधार पर ठुकरा दिया गया कि वह बहुत महँगा था।"], ["She has a tendency to underestimate her own abilities.", "उसकी प्रवृत्ति है कि वह अपनी क्षमताओं को कम आँकती है।"], ["Hardly had the meeting begun when the power went out.", "मीटिंग शुरू हुई ही थी कि बिजली चली गई।"], ["The extent to which technology has changed our lives is remarkable.", "तकनीक ने हमारे जीवन को जिस हद तक बदला है, वह उल्लेखनीय है।"], ["He was accused of having misled the investors.", "उस पर निवेशकों को गुमराह करने का आरोप लगा।"], ["Only by practising daily can you master a language.", "रोज़ अभ्यास करके ही आप भाषा में महारत हासिल कर सकते हैं।"], ["The book, though lengthy, is worth reading.", "किताब लंबी है, फिर भी पढ़ने लायक है।"], ["I insist that he be present at the meeting.", "मैं ज़ोर देता हूँ कि वह मीटिंग में उपस्थित रहे।"], ["Such was his confidence that everyone believed him.", "उसका आत्मविश्वास ऐसा था कि सबने उस पर विश्वास किया।"], ["The results were far better than we had anticipated.", "परिणाम हमारी अपेक्षा से कहीं बेहतर थे।"], ["He left the company with a view to starting his own business.", "उसने अपना व्यवसाय शुरू करने के उद्देश्य से कंपनी छोड़ी।"], ["Little did I know that this decision would change my life.", "मुझे बिल्कुल नहीं पता था कि यह फैसला मेरी ज़िंदगी बदल देगा।"], ["The manager demanded that the report be submitted immediately.", "प्रबंधक ने माँग की कि रिपोर्ट तुरंत जमा की जाए।"]]
  ];
  const ALL_SENTENCES = SENTENCES.flatMap((level, li) => level.map(([en, hi]) => ({ en, hi, level: li + 1 })));

  /* ---------- Grammar path: 24 big steps ---------- */
  // [title, formula, hindi explanation, example EN, example HI, wrong, right]
  const GRAMMAR = [
    ["Sentence order (Subject + Verb + Object)", "Subject + Verb + Object", "Hindi me verb aksar aakhir me aata hai, English me beech me. Pehle kaun, phir kaam, phir cheez.", "I drink tea.", "मैं चाय पीता हूँ।", "I tea drink.", "I drink tea."],
    ["am / is / are", "I am · He/She/It is · You/We/They are", "I ke saath am, ek vyakti ke saath is, zyada logo ya you ke saath are.", "They are ready.", "वे तैयार हैं।", "They is ready.", "They are ready."],
    ["a / an / the", "a + consonant sound · an + vowel sound · the = specific", "Pehli baar kisi ek cheez ke liye a/an, khaas cheez ke liye the.", "I need an umbrella.", "मुझे एक छाता चाहिए।", "I need a umbrella.", "I need an umbrella."],
    ["have / has", "I/You/We/They have · He/She/It has", "Paas hone ya sambandh ke liye have/has. He/she ke saath has.", "She has two sisters.", "उसकी दो बहनें हैं।", "She have two sisters.", "She has two sisters."],
    ["Simple present (roz ka kaam)", "Subject + verb (+s/es with he/she/it)", "Roz hone wale kaam aur sach baaton ke liye. He/she ke saath verb me s lagta hai.", "He plays cricket.", "वह क्रिकेट खेलता है।", "He play cricket.", "He plays cricket."],
    ["Negatives with do/does not", "I/You/We/They do not + verb · He/She does not + verb", "Nahi wala sentence: does not ke baad verb bina s ke.", "She does not like coffee.", "उसे कॉफ़ी पसंद नहीं है।", "She does not likes coffee.", "She does not like coffee."],
    ["Questions with do/does", "Do/Does + subject + verb + ?", "Sawaal shuru karo Do/Does se, verb simple rakho.", "Does he speak English?", "क्या वह अंग्रेज़ी बोलता है?", "Does he speaks English?", "Does he speak English?"],
    ["Wh-questions", "What/Where/When/Why/How + helping verb + subject", "Kya, kahan, kab, kyun, kaise — sawaal wala shabd sabse pehle.", "Where are you going?", "आप कहाँ जा रहे हैं?", "Where you are going?", "Where are you going?"],
    ["Present continuous (abhi ho raha hai)", "am/is/are + verb-ing", "Jo kaam abhi ho raha hai uske liye is/are + ing.", "I am learning English.", "मैं अंग्रेज़ी सीख रहा हूँ।", "I learning English.", "I am learning English."],
    ["in / on / at", "in = andar/bada samay · on = upar/din · at = exact jagah/samaya", "In the room, on Monday, at seven — ye teen yaad kar lo.", "The book is on the table.", "किताब मेज़ पर है।", "I arrive in seven.", "I arrive at seven."],
    ["can / could (sakna, vinamr request)", "can + verb · Could you please + verb?", "Can = sakta hai. Could you please = vinamr tareeke se maangna.", "Could you please help me?", "क्या आप कृपया मेरी मदद कर सकते हैं?", "Could you to help me?", "Could you help me?"],
    ["Simple past (ho gaya kaam)", "Subject + verb-ed / irregular (go→went)", "Beeta hua pura kaam. Yesterday, last night jaise shabd ishara hain.", "I went to the market yesterday.", "मैं कल बाज़ार गया था।", "I go to market yesterday.", "I went to the market yesterday."],
    ["did not + verb", "Subject + did not + base verb", "Past ka nahi: did not ke baad verb apne pehle roop me.", "I did not sleep well.", "मैं अच्छी तरह नहीं सो पाया।", "I did not slept well.", "I did not sleep well."],
    ["will (future)", "Subject + will + verb", "Aane wale samay ka faisla ya vaada: will + verb.", "I will call you later.", "मैं आपको बाद में फ़ोन करूँगा।", "I will calls you.", "I will call you."],
    ["going to (plan)", "am/is/are + going to + verb", "Pehle se bana plan batane ke liye going to.", "We are going to visit our village.", "हम अपने गाँव जाने वाले हैं।", "We going to visit village.", "We are going to visit our village."],
    ["Comparatives (zyada / kam)", "adjective + er + than · more + adjective + than", "Do cheezon ki tulna: bigger than, more useful than.", "This bag is bigger than that one.", "यह बैग उससे बड़ा है।", "This bag is more bigger.", "This bag is bigger."],
    ["Superlatives (sabse)", "the + adjective + est · the most + adjective", "Sabse zyada ke liye the best, the biggest.", "She is the best player in the team.", "वह टीम की सबसे अच्छी खिलाड़ी है।", "She is best player.", "She is the best player."],
    ["Present perfect (have/has + done)", "have/has + past participle", "Beeta kaam jiska asar ab hai. Yesterday ke saath mat use karo.", "I have already sent the email.", "मैं ईमेल पहले ही भेज चुका हूँ।", "I have sent email yesterday.", "I sent the email yesterday."],
    ["for / since", "for + samay ki lambai · since + shuruaat ka samay", "For two years, since 2024 — ye jodi yaad rakho.", "I have lived here for two years.", "मैं यहाँ दो साल से रह रहा हूँ।", "I live here since two years.", "I have lived here for two years."],
    ["should / must / have to", "should = salah · must/have to = zarurat", "Should matlab chahiye (salah), must matlab karna hi padega.", "You should practise every day.", "आपको रोज़ अभ्यास करना चाहिए।", "You should to practise.", "You should practise."],
    ["if sentences (agar...to)", "If + present, will + verb", "Agar aisa hua to waisa hoga — pehle hisse me present tense.", "If you practise, you will improve.", "अगर आप अभ्यास करेंगे तो बेहतर होंगे।", "If you will practise, you improve.", "If you practise, you will improve."],
    ["because / so / but / although", "because = kyunki · so = isliye · but = lekin · although = halanki", "Do baaton ko jodne wale shabd sentence ko bada aur natural banate hain.", "I was tired, so I went to bed early.", "मैं थका था, इसलिए जल्दी सो गया।", "Because I was tired, so I slept.", "I was tired, so I slept early."],
    ["Passive voice (kaam par zor)", "am/is/are/was/were + past participle", "Jab kaam important hai, karne wala nahi: The room was cleaned.", "This bridge was built in 1990.", "यह पुल 1990 में बना था।", "This bridge built in 1990.", "This bridge was built in 1990."],
    ["Reported speech (usne kaha ki...)", "He said (that) + past tense", "Kisi ki baat dohrane par tense ek step peeche jata hai.", "He said he was busy.", "उसने कहा कि वह व्यस्त है।", "He said he is busy yesterday.", "He said he was busy."]
  ];


  const GRAMMAR_EN = [
    "English puts the verb in the middle: who + action + thing. Hindi often puts the verb at the end, so this order needs practice.",
    "Use am with I, is with one person or thing, and are with you, we and they.",
    "Use a or an for one new thing. Use the when both people know which thing you mean.",
    "Use have with I, you, we and they. Use has with he, she and it.",
    "Use the simple present for routines and facts. Add -s or -es after he, she or it.",
    "For negatives, use do not or does not, then the base verb without -s.",
    "Start yes/no questions with Do or Does, then the subject, then the base verb.",
    "Question words come first: what, where, when, why, who and how.",
    "Use am/is/are + verb-ing for actions happening now or around now.",
    "In for enclosed places and longer time, on for surfaces and days, at for exact places and times.",
    "Can shows ability. Could you please...? is a polite way to ask for help.",
    "Use the simple past for finished actions. Watch irregular verbs: go-went, see-saw, buy-bought.",
    "For past negatives, use did not + base verb. Never add -ed after did not.",
    "Use will + verb for future decisions, promises and predictions.",
    "Use going to for plans you have already decided.",
    "Compare two things with -er than or more ... than. Never use both together.",
    "Use the + -est or the most ... for the number one thing in a group.",
    "Use have/has + past participle for past actions connected to now. Do not use yesterday with it.",
    "For + a length of time (for two years). Since + a starting point (since 2024).",
    "Should gives advice. Must and have to show necessity or a strong rule.",
    "In if-sentences about the future, use present tense after if, and will in the other part.",
    "Linking words join ideas: because gives a reason, so gives a result, but shows contrast, although shows surprise.",
    "Use the passive when the action matters more than the person: be + past participle.",
    "When you report speech, the tense usually moves one step back: is becomes was, will becomes would."
  ];

  /* ---------- Vocabulary bank with spaced repetition ---------- */
  const VOCAB = [["confident","आत्मविश्वासी","I feel confident when I practise."],["reliable","भरोसेमंद","My colleague is reliable."],["improve","सुधारना","I want to improve my English."],["available","उपलब्ध","Are you available today?"],["opportunity","अवसर","This is a good opportunity."],["patient","धैर्यवान","Be patient with yourself."],["schedule","समय-सारणी","Check my work schedule."],["comfortable","आरामदायक","I feel comfortable here."],["recommend","सिफ़ारिश करना","Could you recommend a book?"],["hesitate","हिचकिचाना","Do not hesitate to ask."],["convenient","सुविधाजनक","Is 5 PM convenient?"],["appreciate","आभारी होना","I appreciate your help."],["decision","फैसला","It was a good decision."],["experience","अनुभव","I have two years of experience."],["necessary","ज़रूरी","Sleep is necessary."],["important","महत्वपूर्ण","This is very important."],["difficult","मुश्किल","English is not difficult."],["easy","आसान","This lesson is easy."],["busy","व्यस्त","I am busy today."],["free","खाली / मुफ़्त","Are you free now?"],["ready","तैयार","I am ready to start."],["careful","सावधान","Be careful on the road."],["quickly","जल्दी से","Please come quickly."],["slowly","धीरे-धीरे","Speak slowly, please."],["together","साथ में","We learn together."],["always","हमेशा","She always helps me."],["never","कभी नहीं","I never give up."],["sometimes","कभी-कभी","Sometimes I feel nervous."],["usually","आमतौर पर","I usually wake up early."],["already","पहले ही","I have already eaten."],["finally","आख़िरकार","Finally, I understood."],["suddenly","अचानक","Suddenly it started raining."],["probably","शायद","He will probably come."],["certainly","ज़रूर","Certainly, I can help."],["especially","ख़ास तौर पर","I like fruits, especially mangoes."],["healthy","स्वस्थ","Eat healthy food."],["hungry","भूखा","I am very hungry."],["thirsty","प्यासा","I am thirsty."],["tired","थका हुआ","I am tired today."],["happy","खुश","I am happy to see you."],["angry","गुस्सा","Do not be angry."],["afraid","डरा हुआ","Do not be afraid to speak."],["proud","गर्व","I am proud of you."],["surprised","हैरान","I was surprised."],["interested","रुचि रखने वाला","I am interested in English."],["excited","उत्साहित","I am excited about tomorrow."],["nervous","घबराया हुआ","I feel nervous before speaking."],["polite","विनम्र","Be polite with everyone."],["honest","ईमानदार","He is an honest man."],["kind","दयालु","She is very kind."],["strong","मज़बूत","You are strong."],["weak","कमज़ोर","I feel weak today."],["young","जवान","He is young and energetic."],["beautiful","सुंदर","This place is beautiful."],["expensive","महँगा","This phone is expensive."],["cheap","सस्ता","This shirt is cheap."],["near","पास","The station is near."],["far","दूर","My home is far from here."],["early","जल्दी","Come early tomorrow."],["late","देर","Sorry, I am late."],["enough","काफ़ी","I have enough time."],["plenty","बहुत सारा","We have plenty of food."],["several","कई","I have several questions."],["recently","हाल ही में","I met him recently."],["immediately","तुरंत","Please reply immediately."],["carefully","ध्यान से","Listen carefully."],["clearly","साफ़ तौर पर","Speak clearly."],["exactly","बिल्कुल सही","That is exactly right."],["almost","लगभग","I am almost ready."],["instead","के बजाय","Drink water instead of soda."],["besides","के अलावा","Besides English, I learn computers."],["however","हालाँकि","However, I will try again."],["therefore","इसलिए","Therefore, practise daily."],["although","हालाँकि","Although it is hard, I will learn."],["unless","जब तक नहीं","Unless you try, you cannot learn."],["until","तक","Wait until I come."],["during","के दौरान","During the class, listen well."],["between","के बीच","Sit between us."],["behind","के पीछे","The car is behind the house."],["across","के पार","Across the road is a shop."],["towards","की ओर","Walk towards the station."],["without","के बिना","Tea without sugar, please."],["within","के अंदर / के भीतर","Finish within one hour."],["inevitable","अपरिहार्य — jo hona hi hai","Change is inevitable."],["substantial","काफ़ी बड़ा","A substantial amount of money."],["consequence","परिणाम","Every action has a consequence."],["perspective","दृष्टिकोण","Look at it from my perspective."],["approximately","लगभग","Approximately fifty people came."],["nevertheless","फिर भी","Nevertheless, he continued."],["furthermore","इसके अलावा","Furthermore, it saves time."],["consequently","परिणामस्वरूप","Consequently, prices rose."],["reluctant","अनिच्छुक","He was reluctant to speak."],["thorough","पूरी तरह से / गहराई से","A thorough check is needed."],["inefficient","अकुशल","An inefficient system wastes time."],["controversial","विवादास्पद","A controversial decision."],["comprehensive","व्यापक","A comprehensive guide."],["preliminary","प्रारंभिक","Preliminary results are out."],["simultaneously","एक साथ","Both happened simultaneously."],["inevitably","अनिवार्य रूप से","Inevitably, things change."],["meticulous","बहुत सावधानी से","Meticulous planning."],["ambiguous","अस्पष्ट","An ambiguous answer."],["pragmatic","व्यावहारिक","A pragmatic approach."],["resilient","मज़बूत / जल्दी संभलने वाला","She is resilient."]];

  /* ---------- Situation sentence sets ---------- */
  const SITUATIONS = {
    "At home": [["I am getting ready.", "मैं तैयार हो रहा हूँ।"], ["Please open the door.", "कृपया दरवाज़ा खोलिए।"], ["Dinner is ready.", "खाना तैयार है।"], ["I will be home by eight.", "मैं आठ बजे तक घर आ जाऊँगा।"], ["Turn off the light, please.", "कृपया लाइट बंद कर दीजिए।"]],
    "Shopping": [["How much is this?", "यह कितने का है?"], ["That is too expensive.", "यह बहुत महँगा है।"], ["Do you have a smaller size?", "क्या छोटा साइज़ है?"], ["I am just looking, thank you.", "मैं बस देख रहा हूँ, धन्यवाद।"], ["Can I pay by card?", "क्या मैं कार्ड से भुगतान कर सकता हूँ?"]],
    "At work": [["I have finished my work.", "मैंने अपना काम खत्म कर लिया है।"], ["Could you check this, please?", "क्या आप कृपया इसे देख सकते हैं?"], ["I need some more time.", "मुझे कुछ और समय चाहिए।"], ["The meeting starts at ten.", "मीटिंग दस बजे शुरू होती है।"], ["I will send it today.", "मैं इसे आज भेज दूँगा।"]],
    "On the phone": [["Hello, who is speaking?", "हैलो, कौन बोल रहा है?"], ["Please hold on for a moment.", "कृपया एक पल रुकिए।"], ["I will call you back.", "मैं आपको वापस फ़ोन करूँगा।"], ["Your voice is not clear.", "आपकी आवाज़ साफ़ नहीं आ रही।"], ["Can you hear me now?", "क्या अब आप मुझे सुन सकते हैं?"]],
    "Travel": [["Where is the bus stop?", "बस स्टॉप कहाँ है?"], ["One ticket to Delhi, please.", "दिल्ली के लिए एक टिकट दीजिए।"], ["How far is the station?", "स्टेशन कितनी दूर है?"], ["Please stop here.", "कृपया यहाँ रोकिए।"], ["I am new to this city.", "मैं इस शहर में नया हूँ।"]],
    "At the doctor": [["I have a headache.", "मेरे सिर में दर्द है।"], ["I have fever since yesterday.", "मुझे कल से बुखार है।"], ["Please take this medicine twice a day.", "यह दवा दिन में दो बार लीजिए।"], ["I need rest for two days.", "मुझे दो दिन आराम चाहिए।"], ["Where is the nearest hospital?", "सबसे नज़दीकी अस्पताल कहाँ है?"]]
  };

  /* ---------- helpers to build cards ---------- */
  function card(id, eyebrow, title, intro) {
    const el = document.createElement("section");
    el.className = "ni-card"; if (id) el.id = id;
    el.innerHTML = `<p class="ni-eyebrow">${esc(eyebrow)}</p><h2>${esc(title)}</h2><p>${esc(intro)}</p>`;
    return el;
  }
  function btn(label, cls, fn) {
    const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn " + (cls || ""); b.textContent = label;
    b.addEventListener("click", fn); return b;
  }
  function voiceRow(getEn, getHi, statusEl) {
    const row = document.createElement("div"); row.className = "ni-actions";
    row.append(
      btn("🔊 Listen in English", "primary", () => speakEn(getEn(), statusEl)),
      btn("🔊 Hindi meaning", "", () => speakHindi(getHi(), statusEl))
    );
    return row;
  }

  /* ---------- 60-day speaking path ---------- */
  const WEEK_THEMES = ["First steps — talk about yourself", "Your daily routine in English", "Home, family and friends", "Shopping, travel and phone calls", "Work and interview English", "Yesterday and tomorrow", "Longer, natural sentences", "Confidence week — speak without fear", "Final revision and real conversation"];
  const DAY_TASKS = [
    ["pronunciation", "Open Pronunciation, listen to today's 3 sentences and repeat them aloud."],
    ["tutor", "Talk with the AI tutor for 5 minutes. Mistakes are fine."],
    ["listeningPractice", "Listen to one listening task, then answer without looking."],
    ["dailyQuiz", "Finish the 5 Daily Challenge questions."],
    ["stories", "Read one short story and check the Hindi meanings."],
    ["learn", "Complete one lesson in Learn."],
    ["grammarLab", "Understand today's pattern in Grammar Lab and make 3 sentences of your own."]
  ];
  const dayPlan = (day) => {
    const grammar = GRAMMAR[(day - 1) % GRAMMAR.length];
    const level = Math.min(8, Math.ceil(day / 8));
    const sentences = [0, 1, 2].map((k) => ALL_SENTENCES[((day - 1) * 3 + k) % ALL_SENTENCES.length]);
    const task = DAY_TASKS[(day - 1) % DAY_TASKS.length];
    return { day, week: Math.ceil(day / 7), theme: WEEK_THEMES[Math.min(8, Math.floor((day - 1) / 7))], grammar, level, sentences, task };
  };
  function buildSixtyDay() {
    const home = $(".home-v2"); if (!home || $("#sixtyDayPath")) return;
    const state = store.get("100ni-60day-v1", { done: [], current: 1 });
    const el = card("sixtyDayPath", "SPEAK IN 60 DAYS", "Day 1–60 Speaking Path",
      "Just 30–45 minutes a day: 3 new sentences, 1 grammar pattern, 1 small task. The level rises slowly. Tick each day when you finish it.");
    const prog = document.createElement("div"); prog.className = "ni-progress"; prog.innerHTML = "<span></span>";
    const progText = document.createElement("p"); progText.className = "ni-meta";
    const detail = document.createElement("div");
    const grid = document.createElement("div"); grid.className = "ni-day-grid";
    el.append(prog, progText, detail, grid);
    const render = () => {
      const done = new Set(state.done);
      prog.firstChild.style.width = Math.round(done.size / 60 * 100) + "%";
      progText.textContent = done.size + " / 60 days complete · You are on Day " + state.current;
      const plan = dayPlan(state.current);
      detail.innerHTML = `
        <p class="ni-meta">Week ${plan.week} · ${esc(plan.theme)} · Level ${plan.level}</p>
        <h3 style="margin:6px 0">Day ${plan.day}: ${esc(plan.grammar[0])}</h3>
        <p><b>Pattern:</b> ${esc(plan.grammar[1])}<br>${esc(plan.grammar[2])}</p>
        ${plan.sentences.map((s) => `<p class="ni-sentence" style="font-size:19px">${esc(s.en)}</p><p class="ni-hindi">${esc(s.hi)}</p>`).join("")}
        <p><b>Today's task:</b> ${esc(plan.task[1])}</p>`;
      const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
      const actions = document.createElement("div"); actions.className = "ni-actions";
      actions.append(
        btn("🔊 Listen to sentences", "primary", () => speakEn(plan.sentences.map((s) => s.en).join(" "), status)),
        btn("🔊 Hindi meaning", "", () => speakHindi(plan.sentences.map((s) => s.hi).join(" "), status)),
        btn("Start the task →", "", () => goTo(plan.task[0])),
        btn(done.has(plan.day) ? "✓ Day complete" : "Mark day complete ✓", "", () => {
          if (!done.has(plan.day)) { state.done.push(plan.day); activity("practice", "60-day path: Day " + plan.day); }
          if (state.current < 60) state.current += 1;
          store.set("100ni-60day-v1", state); render();
        }),
        btn("Next day →", "", () => {
          const next = Math.min(60, state.current + 1);
          if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(dayPlan(next).level, "Day " + next)) return;
          state.current = next; store.set("100ni-60day-v1", state); render();
        })
      );
      detail.append(actions, status);
      grid.innerHTML = "";
      for (let d = 1; d <= 60; d++) {
        const b = document.createElement("button"); b.type = "button"; b.textContent = done.has(d) ? "✓" : String(d);
        b.className = (done.has(d) ? "done " : "") + (d === state.current ? "current" : "");
        b.setAttribute("aria-label", "Day " + d);
        const dayLevel = dayPlan(d).level;
        const dayLocked = window.NI_STAGE && !window.NI_STAGE.isLevelUnlocked(dayLevel) && !done.has(d);
        if (dayLocked) { b.textContent = "🔒"; b.classList.add("ni-locked-item"); }
        b.addEventListener("click", () => {
          if (dayLocked && !window.NI_STAGE.canOpenLevel(dayLevel, "Day " + d)) return;
          state.current = d; store.set("100ni-60day-v1", state); render();
        });
        grid.append(b);
      }
    };
    render();
    const quick = $(".home-daily-links");
    if (quick) quick.before(el); else home.append(el);
  }

  /* ---------- Fresh sentence deck (progressive Next) ---------- */
  function buildSentenceDeck() {
    const host = $("#dailyBites .dashboard-grid") || $("#dailyBites"); if (!host || $("#freshSentences")) return;
    const state = store.get("100ni-deck-v1", { index: 0, seen: 0 });
    let order = shuffle(ALL_SENTENCES.map((_, i) => i));
    const el = card("freshSentences", "A NEW SENTENCE EVERY TIME", "Fresh Sentences — tap Next, learn a new one",
      "The level rises slowly. Listen to the sentence, check the Hindi meaning, then say it aloud. This deck never ends — Next always gives you a new sentence.");
    const meta = document.createElement("p"); meta.className = "ni-meta";
    const en = document.createElement("p"); en.className = "ni-sentence";
    const hi = document.createElement("p"); hi.className = "ni-hindi";
    const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
    let current = ALL_SENTENCES[order.find((i) => ALL_SENTENCES[i].level <= (window.NI_STAGE ? window.NI_STAGE.unlockedLevel() : 8))] || ALL_SENTENCES[0];
    const show = () => {
      meta.textContent = "Level " + current.level + " / 8 · " + state.seen + " sentences seen";
      en.textContent = current.en; hi.textContent = current.hi;
    };
    const actions = document.createElement("div"); actions.className = "ni-actions";
    actions.append(
      btn("🔊 English", "primary", () => speakEn(current.en, status)),
      btn("🔊 Hindi meaning", "", () => speakHindi(current.hi, status)),
      btn("Next sentence →", "primary", () => {
        state.seen += 1;
        const stageCap = window.NI_STAGE ? window.NI_STAGE.unlockedLevel() : 8;
        const maxLevel = Math.min(stageCap, 1 + Math.floor(state.seen / 14));
        const pool = ALL_SENTENCES.filter((s) => s.level <= maxLevel && s.en !== current.en);
        current = pool[Math.floor(Math.random() * pool.length)];
        store.set("100ni-deck-v1", state); show();
        if (state.seen % 10 === 0) activity("practice", "Fresh sentences: " + state.seen + " seen");
      })
    );
    // Situation sets
    const sitTitle = document.createElement("p"); sitTitle.className = "ni-meta"; sitTitle.textContent = "Sentences by situation:";
    const sitRow = document.createElement("div"); sitRow.className = "ni-actions";
    Object.entries(SITUATIONS).forEach(([name, list]) => {
      sitRow.append(btn(name, "", () => {
        const pick = list[Math.floor(Math.random() * list.length)];
        current = { en: pick[0], hi: pick[1], level: current.level }; show();
        status.textContent = name + " — tap Next for another sentence from this situation.";
      }));
    });
    el.append(meta, en, hi, actions, status, sitTitle, sitRow);
    host.append(el); show();
  }

  /* ---------- Big grammar lessons (24) + grammar path ---------- */
  function lessonExamples(index) {
    // 8 examples: authored example + bank sentences around this step
    const g = GRAMMAR[index];
    const pool = ALL_SENTENCES.filter((s) => s.level <= Math.min(8, 2 + Math.floor(index / 4)));
    const picks = [];
    for (let k = 0; k < 7; k++) picks.push(pool[(index * 7 + k * 3) % pool.length]);
    return [{ en: g[3], hi: g[4] }, ...picks];
  }
  function buildBigLessons() {
    const learn = $("#learn"); if (!learn || $("#bigLessons")) return;
    const done = new Set(store.get("100ni-big-lessons-v1", []));
    const el = card("bigLessons", "BIG LESSONS · STEP-BY-STEP GRAMMAR", "Grammar Lessons — understand fully, then speak",
      GRAMMAR.length + " big lessons. Each lesson has the pattern, many examples with voice, common mistakes, speaking practice and a mini-quiz. Hindi is used only for meanings and short hard-point notes.");
    const list = document.createElement("div"); list.className = "ni-grammar-list";
    const view = document.createElement("div"); view.id = "bigLessonView";
    el.append(list, view);
    window.NI_BIG3_TITLES = GRAMMAR.map((g) => g[0]);
    const openLesson = (index) => {
      if (window.NI_STAGE && !window.NI_STAGE.canOpenLesson("big3", index)) return;
      const g = GRAMMAR[index];
      const examples = lessonExamples(index);
      $$("button", list).forEach((b, i) => b.classList.toggle("active", i === index));
      view.innerHTML = `
        <p class="ni-meta" style="margin-top:18px">Lesson ${index + 1} / ${GRAMMAR.length}</p>
        <h3 style="font-size:24px;margin:6px 0">${esc(g[0])}</h3>
        <p><b>Pattern / Formula:</b> ${esc(g[1])}</p>
        <p>${esc(GRAMMAR_EN[index])}</p>
        <p class="ni-hindi"><b>Hindi note:</b> ${esc(g[2])}</p>
        <p class="ni-meta">When to use it</p><p>Use this pattern in daily speaking first with short sentences. Say each example aloud three times: slow, normal, then without looking. Then change one word and make your own sentence — this is how the pattern becomes yours.</p>
        <p class="ni-meta">Examples — listen and repeat</p>
        ${examples.map((s) => `<p class="ni-sentence" style="font-size:18px">${esc(s.en)}</p><p class="ni-hindi">${esc(s.hi)}</p>`).join("")}
        <p class="ni-meta">Common mistake Hindi speakers make</p>
        <p>❌ ${esc(g[5])}<br>✅ <b>${esc(g[6])}</b></p>
        <p class="ni-meta">Speaking practice</p>
        <p>Say every example aloud without looking. Then make 3 new sentences about your own life with this pattern and practise them with the AI tutor (floating chat button, bottom right).</p><p class="ni-meta">Listening practice</p><p>Play all examples, close your eyes, and repeat each sentence after the voice. If you miss a word, play it again — do not read first.</p>
        <p class="ni-meta">Mini-quiz — check yourself</p><div class="ni-quiz-box"></div>
        <p class="ni-meta">Revision</p>
        <p>Revise this lesson for 5 minutes tomorrow. After 3 days, try to say the examples without looking. After 7 days, teach the pattern to someone else in simple words. This spaced revision is how grammar stays in memory.</p>`;
      const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
      const actions = document.createElement("div"); actions.className = "ni-actions";
      actions.append(
        btn("🔊 Listen to all examples", "primary", () => speakEn(examples.map((s) => s.en).join(" "), status)),
        btn("🔊 Hindi meanings", "", () => speakHindi(examples.map((s) => s.hi).join(" "), status)),
        btn("Practise with AI tutor →", "", () => goTo("tutor")),
        btn(done.has(index) ? "✓ Lesson complete" : "Mark lesson complete ✓", "", (e) => {
          done.add(index); store.set("100ni-big-lessons-v1", [...done]);
          e.target.textContent = "✓ Lesson complete"; activity("lesson", "Grammar lesson: " + g[0]); renderList();
          window.NI_STAGE?.refresh();
        }),
        btn("Next lesson →", "primary", () => openLesson((index + 1) % GRAMMAR.length))
      );
      view.append(actions, status);
      // mini-quiz: choose correct sentence
      const box = $(".ni-quiz-box", view);
      const q = document.createElement("p"); q.textContent = "Choose the correct sentence:";
      const opts = shuffle([{ t: g[6], ok: true }, { t: g[5], ok: false }]);
      const fb = document.createElement("p"); fb.className = "ni-status";
      box.append(q);
      opts.forEach((o) => {
        const b = btn(o.t, "", () => {
          $$("button", box).forEach((x) => { x.disabled = true; });
          b.classList.add(o.ok ? "answer-correct" : "answer-wrong");
          fb.textContent = o.ok ? "✓ Correct! " + GRAMMAR_EN[index] : "Not quite. Correct: " + g[6] + " — " + GRAMMAR_EN[index];
        });
        b.style.display = "block"; b.style.margin = "8px 0"; b.style.textAlign = "left"; b.style.width = "100%";
        box.append(b);
      });
      box.append(fb);
      view.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const renderList = () => {
      list.innerHTML = "";
      GRAMMAR.forEach((g, i) => {
        const b = document.createElement("button"); b.type = "button";
        const state = window.NI_STAGE ? window.NI_STAGE.lessonState("big3", i) : "current";
        b.classList.toggle("ni-locked-item", state === "locked");
        b.innerHTML = `<b>${state === "done" ? "✓ " : state === "locked" ? "🔒 " : "▶ "}${i + 1}. ${esc(g[0])}</b><small>${state === "locked" ? "Locked · Complete the previous lesson to open this one" : esc(g[1])}</small>`;
        b.addEventListener("click", () => openLesson(i));
        list.append(b);
      });
    };
    renderList();
    window.NI_OPEN_BIG3 = (index) => { openLesson(index); };
    learn.append(el);
  }

  /* ---------- Level-wise quizzes, fresh every Next ---------- */
  function quizQuestion(level) {
    const maxLevel = level === "beginner" ? 2 : level === "intermediate" ? 4 : level === "advanced" ? 6 : 8;
    const minLevel = level === "beginner" ? 1 : level === "intermediate" ? 3 : level === "advanced" ? 5 : 7;
    const pool = ALL_SENTENCES.filter((s) => s.level >= minLevel && s.level <= maxLevel);
    const item = pool[Math.floor(Math.random() * pool.length)];
    const type = Math.floor(Math.random() * 3);
    if (type === 0) {
      const wrong = shuffle(pool.filter((s) => s.hi !== item.hi)).slice(0, 3).map((s) => s.hi);
      return { q: "What is the Hindi meaning of this sentence?\n“" + item.en + "”", options: shuffle([item.hi, ...wrong]), answer: item.hi,
        explain: "“" + item.en + "” means: " + item.hi };
    }
    if (type === 1) {
      const wrong = shuffle(pool.filter((s) => s.en !== item.en)).slice(0, 3).map((s) => s.en);
      return { q: "What is the correct English for this Hindi?\n“" + item.hi + "”", options: shuffle([item.en, ...wrong]), answer: item.en,
        explain: "The correct English is: " + item.en + " (" + item.hi + ")" };
    }
    const gPool = GRAMMAR.slice(0, level === "beginner" ? 10 : level === "intermediate" ? 18 : 24);
    const g = gPool[Math.floor(Math.random() * gPool.length)];
    const others = shuffle(gPool.filter((x) => x !== g)).slice(0, 2).map((x) => x[5]);
    return { q: "Choose the correct sentence (" + g[0] + "):", options: shuffle([g[6], g[5], ...others]), answer: g[6],
      explain: "Correct: " + g[6] + " — " + g[2] };
  }
  function buildLevelQuiz() {
    const host = $("#dailyQuiz"); if (!host || $("#levelQuiz")) return;
    const el = card("levelQuiz", "QUIZ BY LEVEL", "Quiz — Easy to Very Hard",
      "A new question on every Next. After you answer, a short Hindi explanation shows why it is correct. Play as much as you like — the questions never end. Finish 10 questions with at least 7 correct to pass your level quiz.");
    let level = "beginner", score = 0, total = 0, current = null, passRecorded = false;
    const BAND_LEVELS = { beginner: [1, 2], intermediate: [3, 4], advanced: [5, 6], veryhard: [7, 8] };
    const levelRow = document.createElement("div"); levelRow.className = "ni-actions";
    const qEl = document.createElement("p"); qEl.className = "ni-sentence"; qEl.style.fontSize = "19px"; qEl.style.whiteSpace = "pre-line";
    const optsEl = document.createElement("div");
    const fb = document.createElement("p"); fb.className = "ni-status"; fb.setAttribute("role", "status");
    const scoreEl = document.createElement("p"); scoreEl.className = "ni-meta";
    const nextBtn = btn("Next question →", "primary", () => render());
    nextBtn.hidden = true;
    const render = () => {
      current = quizQuestion(level);
      qEl.textContent = current.q; fb.textContent = ""; nextBtn.hidden = true;
      scoreEl.textContent = level.toUpperCase() + " · Score " + score + " / " + total;
      optsEl.innerHTML = "";
      current.options.forEach((opt) => {
        const b = btn(opt, "", () => {
          total += 1;
          const ok = opt === current.answer;
          if (ok) score += 1;
          $$("button", optsEl).forEach((x) => { x.disabled = true; if (x.textContent === current.answer) x.classList.add("answer-correct"); });
          if (!ok) b.classList.add("answer-wrong");
          fb.textContent = (ok ? "✓ Correct! " : "Not quite. ") + current.explain;
          scoreEl.textContent = level.toUpperCase() + " · Score " + score + " / " + total;
          if (total === 10 && !passRecorded) {
            passRecorded = true;
            const passed = window.NI_STAGE?.recordQuizResult(BAND_LEVELS[level], score, total);
            fb.textContent += passed
              ? " 🎉 Level quiz passed (" + score + "/10)! The next level can now unlock."
              : " Level quiz: " + score + "/10 — you need 7/10 to pass. Keep practising and try again.";
          }
          nextBtn.hidden = false;
          if (total % 10 === 0) activity("quiz", "Level quiz " + level + ": " + score + "/" + total);
        });
        b.style.display = "block"; b.style.width = "100%"; b.style.textAlign = "left"; b.style.margin = "8px 0"; b.style.minHeight = "52px";
        optsEl.append(b);
      });
    };
    [["beginner", "🌱 Beginner (easy)"], ["intermediate", "🌿 Intermediate"], ["advanced", "🌳 Advanced (hard)"], ["veryhard", "🔥 Very Hard (expert)"]].forEach(([key, label]) => {
      const needLevel = BAND_LEVELS[key][0];
      const locked = window.NI_STAGE && !window.NI_STAGE.isLevelUnlocked(needLevel);
      const b = btn((locked ? "🔒 " : "") + label, "", () => {
        if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(needLevel, "This quiz")) return;
        level = key; score = 0; total = 0; passRecorded = false; render();
      });
      if (locked) b.classList.add("ni-locked-item");
      levelRow.append(b);
    });
    window.NI_START_STAGE_QUIZ = (stageLevel) => {
      const band = Object.keys(BAND_LEVELS).find((key) => BAND_LEVELS[key].includes(stageLevel)) || "beginner";
      level = band; score = 0; total = 0; passRecorded = false; render();
      fb.textContent = "Level " + stageLevel + " quiz: answer 10 questions, at least 7 correct to pass.";
    };
    el.append(levelRow, scoreEl, qEl, optsEl, fb, nextBtn);
    host.after(el); render();
  }

  /* ---------- Vocabulary spaced repetition deck: 10,000 words ----------
     Data: data/words-01.json .. words-10.json (1,000 words each, lazy-loaded;
     see data/README.md for source + licence). Words come in batches of 100:
     finish (start) 80 words of a batch to unlock the next batch — never all
     at once. Progress uses the original key/format, so existing deck
     progress and saved words carry over unchanged. */
  const DECK_TOTAL = 10000, DECK_BATCH = 100, DECK_UNLOCK = 80;
  function deckBatchUnlocked(batch, state, wordsByBatch) {
    if (batch <= 0) return true;
    const prev = wordsByBatch[batch - 1] || [];
    return prev.filter((w) => state[w]).length >= DECK_UNLOCK;
  }
  window.NI_DECK = { total: DECK_TOTAL, batchSize: DECK_BATCH, unlockStarted: DECK_UNLOCK, batchUnlocked: deckBatchUnlocked };
  function buildVocabDeck() {
    const host = $("#vocabularyBook"); if (!host || $("#vocabDeck")) return;
    const intervals = [1, 3, 7, 14, 30, 60, 90];
    const state = store.get("100ni-vocab-sr-v1", {});
    const today = () => new Date().toISOString().slice(0, 10);
    const el = card("vocabDeck", "REMEMBER WORDS · SPACED REPETITION", "Word Deck — 10,000 useful words, one batch at a time",
      "10,000 useful English words with Hindi meanings, in batches of 100. Start 80 words in a batch to unlock the next batch. Tap “I remember” and the word returns after 1, 3, 7, 14, 30, 60, then 90 days. Tap “Again” and it comes back soon.");
    const meta = document.createElement("p"); meta.className = "ni-meta";
    const batchEl = document.createElement("p"); batchEl.className = "ni-meta";
    const search = document.createElement("input");
    search.type = "search"; search.placeholder = "Search unlocked words…";
    search.setAttribute("aria-label", "Search unlocked words");
    search.style.cssText = "width:100%;min-height:48px;margin:8px 0;padding:10px 14px;border-radius:14px;border:1px solid #c9d8e8;font-size:16px";
    const searchOut = document.createElement("div");
    const wordEl = document.createElement("p"); wordEl.className = "ni-sentence";
    const posEl = document.createElement("p"); posEl.className = "ni-meta";
    const meanEl = document.createElement("p"); meanEl.className = "ni-hindi";
    const exEl = document.createElement("p");
    const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
    const actions = document.createElement("div"); actions.className = "ni-actions";
    let chunks = {};          // chunkIndex -> rows
    let loading = null;
    let queue = [], current = null;
    const startedCount = () => Object.keys(state).length;
    const unlockedBatches = () => {
      // A batch is unlocked when the previous batch has 80 started words.
      // Started words are counted from progress keys; batch membership of
      // not-yet-loaded chunks is unknown, so unlock grows chunk by chunk
      // as data loads — in practice the current chunk always covers it.
      let batch = 0;
      while (batch < DECK_TOTAL / DECK_BATCH - 1) {
        const rows = batchWords(batch);
        if (!rows.length) break;
        if (rows.filter(([w]) => state[w]).length < DECK_UNLOCK) break;
        batch += 1;
      }
      return batch + 1; // number of unlocked batches
    };
    const batchWords = (batch) => {
      const chunk = chunks[Math.floor(batch * DECK_BATCH / 1000)];
      if (!chunk) return [];
      const start = (batch * DECK_BATCH) % 1000;
      return chunk.slice(start, start + DECK_BATCH);
    };
    const unlockedWords = () => {
      const rows = [];
      for (let b = 0; b < unlockedBatches(); b += 1) rows.push(...batchWords(b));
      return rows;
    };
    const loadChunk = (index) => {
      if (chunks[index]) return Promise.resolve(chunks[index]);
      const name = "data/words-" + String(index + 1).padStart(2, "0") + ".json";
      return fetch(name).then((r) => { if (!r.ok) throw new Error(name); return r.json(); })
        .then((rows) => { chunks[index] = rows; return rows; });
    };
    const ensureData = () => {
      if (loading) return loading;
      status.textContent = "Loading your words…";
      loading = loadChunk(0).then(async () => {
        // Load further chunks only if progress has already unlocked them.
        let index = 0;
        while (unlockedBatches() * DECK_BATCH > (index + 1) * 1000 && index < 9) {
          index += 1; await loadChunk(index);
        }
        status.textContent = "";
      }).catch(() => {
        // Offline before first download: fall back to the built-in 103 words.
        chunks[0] = VOCAB.map(([w, hi, ex]) => [w, hi, "", ex]);
        status.textContent = "You are offline, so the first words are shown. Connect once to load all 10,000 words.";
      });
      return loading;
    };
    const refill = () => {
      const words = unlockedWords();
      const due = words.filter(([w]) => !state[w] || state[w].due <= today());
      queue = shuffle(due.length ? due : words);
    };
    const show = () => {
      if (!queue.length) refill();
      current = queue[0];
      const batches = unlockedBatches();
      meta.textContent = startedCount() + " / " + DECK_TOTAL + " words started";
      batchEl.textContent = "Batch " + batches + " of " + (DECK_TOTAL / DECK_BATCH) +
        " unlocked · 🔒 " + (DECK_TOTAL / DECK_BATCH - batches) + " batches locked" +
        " · Start " + DECK_UNLOCK + " words in this batch to unlock the next";
      if (!current) { wordEl.textContent = "Loading…"; return; }
      wordEl.textContent = current[0];
      posEl.textContent = current[2] || "";
      meanEl.textContent = "Tap below to see the Hindi meaning";
      exEl.textContent = "";
    };
    const advance = async () => {
      queue.shift();
      // Unlocking may need the next chunk (every 10 batches).
      const needChunk = Math.floor(unlockedBatches() * DECK_BATCH / 1000);
      if (!chunks[needChunk] && needChunk < 10) { try { await loadChunk(needChunk); } catch {} }
      show();
    };
    actions.append(
      btn("🔊 Listen to the word", "primary", () => current && speakEn(current[0] + (current[3] ? ". " + current[3] : ""), status)),
      btn("Show Hindi meaning", "", () => { if (!current) return; meanEl.textContent = current[1]; exEl.textContent = current[3] ? "Example: " + current[3] : ""; }),
      btn("🔊 Hindi meaning", "", () => current && speakHindi(current[1], status)),
      btn("✓ I remember — Next", "primary", () => {
        if (!current) return;
        const rec = state[current[0]] || { step: 0 };
        const days = intervals[Math.min(rec.step, intervals.length - 1)];
        const due = new Date(); due.setDate(due.getDate() + days);
        state[current[0]] = { step: Math.min(rec.step + 1, intervals.length - 1), due: due.toISOString().slice(0, 10) };
        store.set("100ni-vocab-sr-v1", state);
        status.textContent = "Well done. This word will return for revision in " + days + " day(s).";
        advance();
      }),
      btn("↻ Again — Next", "", () => {
        if (!current) return;
        state[current[0]] = { step: 0, due: today() };
        store.set("100ni-vocab-sr-v1", state);
        queue.push(queue.shift()); show();
        status.textContent = "No problem — this word will come back in this session.";
      })
    );
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      searchOut.innerHTML = "";
      if (q.length < 2) return;
      const hits = unlockedWords().filter(([w]) => w.includes(q)).slice(0, 8);
      if (!hits.length) {
        searchOut.innerHTML = "<p class=\"ni-meta\">No unlocked word matches. Locked batches: " +
          (DECK_TOTAL / DECK_BATCH - unlockedBatches()) + " — keep learning to open them.</p>";
        return;
      }
      hits.forEach(([w, hi, pos]) => {
        const p = document.createElement("p");
        p.innerHTML = "<b>" + esc(w) + "</b>" + (pos ? " <small>(" + esc(pos) + ")</small>" : "") +
          " — <span class=\"ni-hindi\">" + esc(hi) + "</span>";
        searchOut.append(p);
      });
    });
    el.append(meta, batchEl, search, searchOut, wordEl, posEl, meanEl, exEl, actions, status);
    host.after(el);
    wordEl.textContent = "Loading…";
    // Lazy: fetch the first chunk only when the deck is near the screen.
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); ensureData().then(show); }
      }, { rootMargin: "600px" });
      io.observe(el);
    } else ensureData().then(show);
  }

  /* ---------- Next buttons + Hindi voice across existing sections ---------- */
  function addNextButtons() {
    const cycleSelect = (selectId, label, hostEl) => {
      const sel = document.getElementById(selectId); if (!sel || !hostEl) return;
      const row = document.createElement("div"); row.className = "ni-next-row";
      row.append(btn(label, "primary", () => {
        sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      }));
      hostEl.append(row);
    };
    cycleSelect("listeningPicker", "Next listening →", $("#listeningPractice .panel") || $("#listeningPractice"));
    cycleSelect("storyPicker", "Next story →", $("#stories .panel") || $("#stories"));
    cycleSelect("grammarPattern", "Next grammar pattern →", $("#grammarLab .panel") || $("#grammarLab"));

    // Pronunciation: fresh phrase deck
    const pron = $("#pronunciation .practice-panel");
    if (pron && !$("#nextPhrase")) {
      const stageCap = window.NI_STAGE ? window.NI_STAGE.unlockedLevel() : 8;
      const phrases = ALL_SENTENCES.filter((s) => s.level <= stageCap).map((s) => s.en);
      let i = Math.floor(Math.random() * phrases.length);
      const row = document.createElement("div"); row.className = "ni-next-row";
      const b = btn("Next phrase →", "primary", () => {
        i = (i + 1 + Math.floor(Math.random() * 5)) % phrases.length;
        const input = $("#practiceText"); if (input) input.value = phrases[i];
        const st = $("#speechStatus"); if (st) st.textContent = "A new sentence is ready. Tap 🔊 to listen, then say it aloud.";
      });
      b.id = "nextPhrase"; row.append(b); pron.append(row);
    }
    // Tutor: next scenario
    const tutorCopy = $("#tutor .tutor-copy");
    if (tutorCopy && !$("#nextScenario")) {
      const row = document.createElement("div"); row.className = "ni-next-row";
      const b = btn("Next situation →", "", () => {
        const buttons = $$("[data-scenario]");
        const cur = buttons.findIndex((x) => x.classList.contains("selected"));
        buttons[(cur + 1) % buttons.length]?.click();
      });
      b.id = "nextScenario"; row.append(b); tutorCopy.append(row);
    }
    // Translator: next example (fills input, does not auto-call AI)
    const trans = $("#translation .translation-panel") || $("#translation");
    if (trans && !$("#nextExample")) {
      const examples = $$("[data-hindi]").map((x) => x.dataset.hindi).filter(Boolean);
      let i = 0;
      const row = document.createElement("div"); row.className = "ni-next-row";
      const b = btn("Next example →", "", () => {
        if (!examples.length) return;
        const input = $("#hindiInput"); if (input) input.value = examples[i++ % examples.length];
        const st = $("#translationStatus"); if (st) st.textContent = "Example ready. Tap Translate.";
      });
      b.id = "nextExample"; row.append(b); trans.append(row);
    }
    // Hindi listen buttons for existing Hindi text
    const addHindiBtn = (textEl, hostEl, statusEl) => {
      if (!textEl || !hostEl || hostEl.querySelector(".ni-hindi-listen")) return;
      const b = btn("🔊 Hindi meaning", "", () => speakHindi(textEl.textContent, statusEl));
      b.classList.add("ni-hindi-listen"); hostEl.append(b);
    };
    addHindiBtn($(".today-meaning"), $(".today-phrase-actions"), $("#phraseShareStatus"));
    addHindiBtn($("#wordOfDayMeaning"), $(".word-day-actions"), $("#wordOfDayStatus"));
    addHindiBtn($("#listeningMeaning"), $("#listeningPractice .panel") || $("#listeningPractice"), $("#listeningStatus"));
    // Story lines: delegate Hindi listen per line when meanings show
    const storyLines = $("#storyLines");
    if (storyLines && !storyLines.dataset.niHindi) {
      storyLines.dataset.niHindi = "1";
      const addButtons = () => $$(".story-line, li, p", storyLines).forEach((line) => {
        if (line.querySelector(".ni-hindi-listen")) return;
        const hindi = [...line.querySelectorAll("*")].find((n) => /[\u0900-\u097F]/.test(n.textContent) && !n.children.length);
        if (!hindi) return;
        const b = btn("🔊 Hindi", "", () => speakHindi(hindi.textContent, $("#storyAudioStatus")));
        b.classList.add("ni-hindi-listen"); b.style.minHeight = "40px"; b.style.padding = "8px 12px";
        line.append(b);
      });
      new MutationObserver(addButtons).observe(storyLines, { childList: true, subtree: true });
      addButtons();
    }
    // Footer About/Contact/Privacy: open the details panel on tap
    $$(".footer-links a[href^='#']").forEach((a) => {
      a.addEventListener("click", () => {
        const target = document.querySelector(a.getAttribute("href"));
        if (target && target.tagName === "DETAILS") target.open = true;
      });
    });
  }

  function init() {
    try { buildSixtyDay(); } catch (e) { console.warn("60-day path", e); }
    try { buildSentenceDeck(); } catch (e) { console.warn("sentence deck", e); }
    try { buildBigLessons(); } catch (e) { console.warn("big lessons", e); }
    try { buildLevelQuiz(); } catch (e) { console.warn("level quiz", e); }
    try { buildVocabDeck(); } catch (e) { console.warn("vocab deck", e); }
    try { addNextButtons(); } catch (e) { console.warn("next buttons", e); }
    window.NI_VOCAB = VOCAB;
    window.NI_CONTENT_COUNTS = {
      sentenceBank: ALL_SENTENCES.length,
      grammarLessons: GRAMMAR.length,
      vocabWords: DECK_TOTAL,
      situationSentences: Object.values(SITUATIONS).flat().length,
      sixtyDayDays: 60
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* Floating AI tutor (every screen) + tappable hard words + save word from chat */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const EXTRA_DICT = { although:"हालाँकि", because:"क्योंकि", however:"हालाँकि / लेकिन", therefore:"इसलिए", experience:"अनुभव", opportunity:"अवसर", responsible:"ज़िम्मेदार", suggestion:"सुझाव", feedback:"राय / प्रतिक्रिया", schedule:"समय-सारणी", appointment:"मुलाकात का तय समय", comfortable:"आरामदायक", confident:"आत्मविश्वासी", necessary:"ज़रूरी", important:"महत्वपूर्ण", difficult:"मुश्किल", immediately:"तुरंत", recently:"हाल ही में", especially:"ख़ास तौर पर", probably:"शायद", certainly:"ज़रूर", finally:"आख़िरकार", suddenly:"अचानक", together:"साथ में", practice:"अभ्यास", practise:"अभ्यास करना", grammar:"व्याकरण", sentence:"वाक्य", meaning:"अर्थ / मतलब", question:"सवाल", answer:"जवाब", mistake:"गलती", correct:"सही", wrong:"गलत", improve:"सुधारना", remember:"याद रखना", forget:"भूलना", understand:"समझना", explain:"समझाना", repeat:"दोहराना", listen:"सुनना", speak:"बोलना", learn:"सीखना", teach:"सिखाना", journey:"यात्रा", neighbour:"पड़ोसी", grocery:"किराना", customer:"ग्राहक", delivery:"डिलीवरी", meeting:"बैठक", interview:"साक्षात्कार", village:"गाँव", traffic:"ट्रैफ़िक", weather:"मौसम", tomorrow:"कल (आने वाला)", yesterday:"कल (बीता हुआ)" };
  const dict = { ...EXTRA_DICT };
  (window.NI_VOCAB || []).forEach(([w, hi]) => { if (!dict[w]) dict[w] = hi; });
  const saveWord = (word, meaning, btnEl) => {
    const clean = String(word || "").trim().toLowerCase();
    if (!clean) return false;
    const hindi = meaning || dict[clean] || "";
    if (typeof window.saveVocabularyWord === "function" && hindi) {
      window.saveVocabularyWord(clean, hindi);
      if (btnEl) { btnEl.textContent = "✓ Saved — in your Vocabulary book"; btnEl.disabled = true; }
      return true;
    }
    // fallback: write in existing format
    try {
      const list = JSON.parse(localStorage.getItem("100ni-vocabulary") || "[]");
      if (!list.some((x) => x.word?.toLowerCase() === clean)) {
        list.unshift({ word: clean, meaning: hindi || "Ask the tutor for the meaning", review: { due: new Date().toISOString().slice(0,10), interval: 0, repetitions: 0, lastReviewed: null } });
        localStorage.setItem("100ni-vocabulary", JSON.stringify(list));
      }
      if (btnEl) { btnEl.textContent = "✓ Saved — in your Vocabulary book"; btnEl.disabled = true; }
      return true;
    } catch { return false; }
  };
  window.niSaveWord = saveWord;

  /* Save-this-word: ONLY when the learner actually asked a word meaning.
     Bug (Yogesh screenshot 2026-12-20): the row scanned the whole reply
     card and matched "meaning" from the "HINDI MEANING" label, offering
     "+ Save this word: meaning" for a normal sentence. Extraction now
     looks only at the learner's own message and rejects filler words. */
  const MEANING_STOPWORDS = new Set(["meaning","matlab","arth","what","this","that","it","the","a","an","word","is","of","ka","ki","ke","hai","kya","mean","means","please","tell","me"]);
  function askedMeaningWord(text) {
    const value = String(text || "").trim();
    if (!value) return null;
    const patterns = [
      /meaning\s+of\s+["'“”]?([A-Za-z][A-Za-z'-]*)/i,
      /what\s+does\s+["'“”]?([A-Za-z][A-Za-z'-]*)["'“”]?\s+mean\b/i,
      /what\s+is\s+(?:the\s+)?meaning\s+of\s+["'“”]?([A-Za-z][A-Za-z'-]*)/i,
      /([A-Za-z][A-Za-z'-]*)\s+(?:ka|ki|ke)\s+(?:matlab|meaning|arth)\b/i,
      /([A-Za-z][A-Za-z'-]*)\s+(?:matlab|meaning)\s*(?:kya|hai|\?|$)/i,
      /([A-Za-z][A-Za-z'-]*)\s+(?:का|की)\s+(?:मतलब|अर्थ)/,
      /["'“”]([A-Za-z][A-Za-z'-]*)["'“”]\s+(?:ka\s+)?(?:matlab|meaning)\b/i
    ];
    for (const pattern of patterns) {
      const match = value.match(pattern);
      const word = match ? match[1].toLowerCase().replace(/['-]$/, "") : "";
      if (word && word.length >= 2 && !MEANING_STOPWORDS.has(word)) return word;
    }
    return null;
  }
  window.NI_ASKED_MEANING_WORD = askedMeaningWord;
  // English-first: a Hindi-heavy AI explanation is replaced with simple
  // English until the updated Worker prompt is deployed (Hindi stays only
  // as the one meaning line).
  const englishExplanation = (text) => {
    const value = String(text || "").trim();
    if (!value) return "";
    const devanagari = (value.match(/[\u0900-\u097F]/g) || []).length;
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    return devanagari > latin
      ? "Use the natural sentence above — it sounds better in everyday English."
      : value;
  };
  window.NI_ENGLISH_EXPLANATION = englishExplanation;

  /* Word popup */
  const popup = document.createElement("div");
  popup.id = "niWordPopup"; popup.setAttribute("role", "dialog"); popup.setAttribute("aria-label", "Word meaning");
  document.body.append(popup);
  const showWord = (word) => {
    const clean = word.toLowerCase().replace(/[^a-z'-]/g, "");
    const hindi = dict[clean];
    popup.innerHTML = "";
    const title = document.createElement("b"); title.textContent = clean;
    const mean = document.createElement("p"); mean.className = "ni-hindi";
    mean.textContent = hindi || "Ask the AI tutor for this word — open the chat below and write: meaning of " + clean;
    const status = document.createElement("p"); status.className = "ni-status";
    const row = document.createElement("div"); row.className = "ni-actions";
    const mk = (label, fn, primary) => { const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn" + (primary ? " primary" : ""); b.textContent = label; b.addEventListener("click", fn); return b; };
    row.append(
      mk("🔊 Pronunciation", () => window.speak?.(clean, status), true),
      mk("🔊 Hindi meaning", () => window.speakHindi?.(hindi || clean, status)),
      mk("＋ Save this word", (e) => saveWord(clean, hindi, e.target)),
      mk("Close ✕", () => popup.classList.remove("open"))
    );
    popup.append(title, mean, row, status);
    popup.classList.add("open");
  };
  window.niShowWord = showWord;

  /* Underline hard words in lessons, stories, quizzes, paragraphs */
  const HARD = new Set(Object.keys(dict));
  function markHardWords(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (node.parentElement.closest("button,script,style,.ni-hard-word,#niChatOverlay,#niWordPopup,#niLockedBox,#stageHome,#lessonPath")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const parts = node.nodeValue.split(/(\b[A-Za-z][a-z'-]{5,}\b)/g);
      if (parts.length < 2) return;
      let changed = false;
      const frag = document.createDocumentFragment();
      parts.forEach((part) => {
        const key = part.toLowerCase();
        if (/^[A-Za-z][a-z'-]+$/.test(part) && (HARD.has(key) || part.length >= 9)) {
          // Inline span, NOT a button: buttons are inline-block and the
          // browser eats the space before them ("tointroduce",
          // "theseexamples" — Yogesh's screenshot, 2026-12-20). A span
          // preserves surrounding spaces/punctuation exactly, so the
          // rendered textContent always equals the original text.
          const b = document.createElement("span");
          b.className = "ni-hard-word"; b.textContent = part;
          b.setAttribute("role", "button"); b.tabIndex = 0;
          b.title = "Tap for Hindi meaning";
          b.addEventListener("click", (e) => { e.stopPropagation(); showWord(part); });
          b.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showWord(part); }
          });
          frag.append(b); changed = true;
        } else frag.append(document.createTextNode(part));
      });
      if (changed) node.replaceWith(frag);
    });
  }
  window.NI_MARK_HARD_WORDS = markHardWords;
  const markAll = () => ["#bigLessonView", "#moreLessonView", "#storyLines", "#levelQuiz", "#lessonView", "#dailyQuiz", "#freshSentences", "#sixtyDayPath", "#hardListening", "#professionalEnglish"]
    .forEach((sel) => markHardWords($(sel)));
  let markTimer = null;
  new MutationObserver(() => { clearTimeout(markTimer); markTimer = setTimeout(markAll, 600); })
    .observe(document.body, { childList: true, subtree: true });
  setTimeout(markAll, 800);

  /* Floating chat overlay — place/state preserved underneath */
  const fab = document.createElement("button");
  fab.id = "niChatFab"; fab.type = "button"; fab.textContent = "💬 AI Tutor";
  fab.setAttribute("aria-label", "Open AI tutor chat");
  const overlay = document.createElement("div");
  overlay.id = "niChatOverlay";
  overlay.innerHTML = `<div class="ni-chat-panel" role="dialog" aria-label="AI tutor chat">
    <div class="ni-chat-head"><b>💬 AI Tutor — ask anything</b><button type="button" class="ni-chat-close">Close ✕</button></div>
    <p class="ni-status">Write in English, Hindi or Hinglish. Ask a word meaning and you can also save the word.</p>
    <div id="niChatMessages"></div>
    <form class="ni-chat-form"><input id="niChatInput" type="text" maxlength="240" placeholder="For example: meaning of confident / Is \"I am agree\" correct?" aria-label="Chat message"><button class="ni-btn primary" type="submit">Send →</button></form>
  </div>`;
  document.body.append(fab, overlay);
  const msgs = $("#niChatMessages", overlay);
  const addMsg = (who, text) => {
    const d = document.createElement("div");
    d.className = "ni-msg " + who; d.textContent = text;
    msgs.append(d); msgs.scrollTop = msgs.scrollHeight; return d;
  };
  addMsg("tutor", "Hello! I am your English tutor. Ask me to correct a sentence, explain a word, or practise a conversation — just write it.");
  fab.addEventListener("click", () => { if (typeof window.NI_OPEN_CHAT === "function") window.NI_OPEN_CHAT(); else { overlay.classList.add("open"); $("#niChatInput", overlay).focus(); } });
  $(".ni-chat-close", overlay).addEventListener("click", () => overlay.classList.remove("open"));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.classList.remove("open"); });

  const saveRow = (word, hindi) => {
    if (!word) return;
    const row = document.createElement("div"); row.className = "ni-actions";
    const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn";
    b.textContent = "＋ Save this word: " + word;
    b.addEventListener("click", () => saveWord(word, hindi || dict[word.toLowerCase()], b));
    const listen = document.createElement("button"); listen.type = "button"; listen.className = "ni-btn";
    listen.textContent = "🔊 " + word;
    listen.addEventListener("click", () => window.speak?.(word));
    row.append(b, listen); msgs.append(row); msgs.scrollTop = msgs.scrollHeight;
  };

  $(".ni-chat-form", overlay).addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = $("#niChatInput", overlay);
    const value = input.value.trim(); if (!value) return;
    const sendButton = $(".ni-chat-form button[type=submit]", overlay);
    if (sendButton?.disabled) return; // double-tap cannot send twice
    if (sendButton) sendButton.disabled = true;
    input.disabled = true;
    input.value = ""; addMsg("user", value);
    const askedWord = askedMeaningWord(value);
    const loading = addMsg("tutor", "Your tutor is thinking… usually 8–20 seconds.");
    let result = null, offline = false;
    try {
      if (typeof window.callLearningAPI !== "function") throw new Error("AI not connected");
      result = await window.callLearningAPI("tutor", value, { scenario: "daily", history: [], lessonContext: "" });
    } catch {
      offline = true;
      const help = window.LanguageEngine?.buildSentenceHelp?.(value);
      if (askedWord && dict[askedWord]) {
        result = { natural: askedWord, hindi: dict[askedWord], explanation: "Meaning found in the offline dictionary." };
      } else if (help) {
        result = { natural: help.natural, hindi: help.hindi, explanation: help.explanation, alternative: help.alternative };
      }
    }
    loading.remove();
    if (sendButton) sendButton.disabled = false;
    input.disabled = false;
    if (!result) { addMsg("tutor", "The AI tutor is busy right now and offline help could not answer that. Please try again in a little while."); return; }
    const lines = [];
    if (result.natural) lines.push("Natural English: " + result.natural);
    if (result.hindi) lines.push("Hindi meaning: " + result.hindi);
    if (result.explanation) lines.push(englishExplanation(result.explanation));
    if (result.reply) lines.push(result.reply);
    if (result.alternative) lines.push("You can also say: " + result.alternative);
    if (offline) lines.push("(Offline help — the AI is busy; you can try again.)");
    addMsg("tutor", lines.join("\n"));
    if (askedWord) saveRow(askedWord, dict[askedWord] || result.hindi);
  });

  /* Main tutor chat: add Save-this-word to tutor cards */
  const chatMessages = $("#chatMessages");
  if (chatMessages) {
    const decorate = () => $$(".sentence-help", chatMessages).forEach((card) => {
      if (card.dataset.niSaveChecked) return;
      card.dataset.niSaveChecked = "1";
      // Only the learner's own preceding message decides: a save row
      // appears solely when they asked a word meaning (never for a
      // normal sentence, never the word "meaning" from a card label).
      let prev = card.previousElementSibling, userText = "";
      while (prev && !prev.classList.contains("user-message")) prev = prev.previousElementSibling;
      if (prev) userText = prev.querySelector("p")?.textContent || "";
      const found = askedMeaningWord(userText);
      if (!found) return;
      const row = document.createElement("div"); row.className = "ni-actions ni-save-word-row";
      const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn";
      b.textContent = "＋ Save this word: " + found;
      b.addEventListener("click", () => saveWord(found, dict[found], b));
      row.append(b); card.append(row);
    });
    new MutationObserver(decorate).observe(chatMessages, { childList: true, subtree: true });
  }
})();

/* Level ladder: absolute-beginner easy -> genuinely hard expert */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const LEVELS = [
    [1, "Absolute Beginner", "Very easy: I am, this is, I need. Speak from day one.", "pronunciation"],
    [2, "Daily Routine", "Everyday actions: I wake up, she goes, we eat.", "dailyBites"],
    [3, "Past & Future", "What happened, what will happen: went, will, going to.", "learn"],
    [4, "Questions & Requests", "Questions and polite requests: Could you please...?", "tutor"],
    [5, "Work English", "Job, meeting and email English.", "tutor"],
    [6, "Natural Sentences", "Longer sentences: although, if, because, the more... the more.", "stories"],
    [7, "Very Hard", "Had I known..., Not only..., No sooner... — genuinely hard English.", "levelQuiz"],
    [8, "Expert", "Were it not for..., Little did I know... — the highest level.", "levelQuiz"]
  ];
  const learn = $("#learn");
  if (learn && !$("#levelLadder")) {
    const el = document.createElement("section");
    el.className = "ni-card"; el.id = "levelLadder";
    el.innerHTML = `<p class="ni-eyebrow">LEVEL LADDER · EASY TO VERY HARD</p>
      <h2>Climb level by level — nothing all at once</h2>
      <p>Level 1 is very easy, for complete beginners. Each level is a little harder than the one before, with no sudden jump. Levels 7–8 are genuinely hard. Complete 4 lessons and pass the level quiz (7/10) to unlock the next level.</p>`;
    const list = document.createElement("div"); list.className = "ni-grammar-list";
    LEVELS.forEach(([n, title, desc, target]) => {
      const b = document.createElement("button"); b.type = "button";
      const unlocked = !window.NI_STAGE || window.NI_STAGE.isLevelUnlocked(n);
      b.classList.toggle("ni-locked-item", !unlocked);
      b.innerHTML = `<b>${unlocked ? "" : "🔒 "}Level ${n} — ${title}</b><small>${unlocked ? desc : "Locked · Finish your current level first (4 lessons + quiz 7/10)"}</small>`;
      b.addEventListener("click", () => {
        if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(n, "Level " + n)) return;
        const t = document.getElementById(target);
        if (t && typeof window.navigateToTarget === "function") window.navigateToTarget(t);
      });
      list.append(b);
    });
    el.append(list); learn.prepend(el);
  }
  // Hard listening + hard story + hard speaking prompts (top levels are real)
  const practice = $("#listeningPractice");
  if (practice && !$("#hardListening")) {
    const TASKS = [
      { title: "Hard Listening 1 — Business call", script: "Although the quarterly results were weaker than anticipated, the management insisted that the long-term strategy remained unchanged, and consequently no major restructuring would be announced this year.",
        hindi: "हालाँकि तिमाही परिणाम अपेक्षा से कमज़ोर थे, प्रबंधन ने ज़ोर दिया कि दीर्घकालिक रणनीति अपरिवर्तित रहेगी, इसलिए इस साल कोई बड़ा पुनर्गठन घोषित नहीं होगा।",
        q: "What did management say?", options: ["The strategy will change immediately", "The long-term strategy remains unchanged", "The company will close"], answer: 1 },
      { title: "Hard Listening 2 — News report", script: "Had the authorities acted sooner, the damage caused by the flooding could have been substantially reduced, according to the preliminary report released on Tuesday.",
        hindi: "अगर अधिकारी पहले कार्रवाई करते, तो बाढ़ से हुआ नुकसान काफ़ी कम हो सकता था, मंगलवार को जारी प्रारंभिक रिपोर्ट के अनुसार।",
        q: "According to the report, what could have reduced the damage?", options: ["Acting sooner", "More rain", "Closing the roads"], answer: 0 },
      { title: "Hard Story — The Decision", script: "Rarely had Meera faced such a difficult choice. Were she to accept the job abroad, she would have to leave her family behind; yet the opportunity, which she had pursued for years, was unlikely to return. After considerable deliberation, she decided that growth, however uncomfortable, was preferable to regret.",
        hindi: "मीरा के सामने शायद ही कभी इतना कठिन चुनाव आया था। अगर वह विदेश की नौकरी स्वीकार करती, तो उसे परिवार छोड़ना पड़ता; फिर भी वह अवसर, जिसके पीछे वह वर्षों से थी, वापस आने की संभावना नहीं थी। काफ़ी सोच-विचार के बाद उसने फैसला किया कि विकास, चाहे कितना भी असहज हो, पछतावे से बेहतर है।",
        q: "Why was the decision difficult?", options: ["The salary was low", "She would have to leave her family", "She disliked the job"], answer: 1 }
    ];
    let idx = 0;
    const el = document.createElement("section");
    el.className = "ni-card"; el.id = "hardListening";
    el.innerHTML = `<p class="ni-eyebrow">LEVEL 7–8 · VERY HARD</p><h2>Hard Listening &amp; Story</h2>
      <p>This is genuinely hard English — long sentences and difficult words. Listen first, then answer. Tap a hard word to see its Hindi meaning.</p>`;
    const title = document.createElement("h3");
    const script = document.createElement("p");
    const hindi = document.createElement("p"); hindi.className = "ni-hindi"; hindi.hidden = true;
    const qEl = document.createElement("p"); qEl.style.fontWeight = "700";
    const opts = document.createElement("div");
    const fb = document.createElement("p"); fb.className = "ni-status"; fb.setAttribute("role", "status");
    const status = document.createElement("p"); status.className = "ni-status";
    const render = () => {
      const t = TASKS[idx];
      title.textContent = t.title; script.textContent = t.script;
      hindi.textContent = t.hindi; hindi.hidden = true;
      qEl.textContent = t.q; fb.textContent = ""; opts.innerHTML = "";
      t.options.forEach((opt, i) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn";
        b.style.display = "block"; b.style.width = "100%"; b.style.textAlign = "left"; b.style.margin = "8px 0";
        b.textContent = opt;
        b.addEventListener("click", () => {
          [...opts.children].forEach((x, xi) => { x.disabled = true; if (xi === t.answer) x.classList.add("answer-correct"); });
          if (i !== t.answer) b.classList.add("answer-wrong");
          fb.textContent = (i === t.answer ? "✓ Correct! " : "Not quite. ") + "Hindi meaning: " + t.hindi;
          hindi.hidden = false;
        });
        opts.append(b);
      });
    };
    const row = document.createElement("div"); row.className = "ni-actions";
    const mk = (label, fn, primary) => { const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn" + (primary ? " primary" : ""); b.textContent = label; b.addEventListener("click", fn); return b; };
    row.append(
      mk("▶ Listen (hard)", () => window.speak?.(TASKS[idx].script, status), true),
      mk("Show Hindi meaning", () => { hindi.hidden = !hindi.hidden; }),
      mk("🔊 Hindi meaning", () => window.speakHindi?.(TASKS[idx].hindi, status)),
      mk("Next hard task →", () => { idx = (idx + 1) % TASKS.length; render(); }, true)
    );
    const speakTitle = document.createElement("p"); speakTitle.className = "ni-meta";
    speakTitle.textContent = "Hard speaking prompts — answer the AI tutor:";
    const prompts = ["Do you think technology has made people less social? Give reasons.",
      "Describe a difficult decision you made and what you learned from it.",
      "If you could change one thing about education in India, what would it be and why?",
      "Some people prefer job security, others prefer freedom. Which do you prefer?"];
    const promptEl = document.createElement("p"); promptEl.style.fontWeight = "700"; promptEl.textContent = prompts[0];
    let pi = 0;
    const prow = document.createElement("div"); prow.className = "ni-actions";
    prow.append(mk("Next hard prompt →", () => { pi = (pi + 1) % prompts.length; promptEl.textContent = prompts[pi]; }));
    el.append(title, script, hindi, qEl, opts, fb, row, status, speakTitle, promptEl, prow);
    practice.after(el);
    if (window.NI_STAGE && !window.NI_STAGE.isLevelUnlocked(7)) {
      [title, script, qEl, opts, row, speakTitle, promptEl, prow].forEach((node) => { node.hidden = true; });
      const lockNote = document.createElement("button");
      lockNote.type = "button"; lockNote.className = "ni-stage-locked-preview";
      lockNote.innerHTML = "<b>🔒 Hard Listening unlocks at Level 7</b><small>" +
        window.NI_STAGE.requirementText(window.NI_STAGE.unlockedLevel()) + "</small>";
      lockNote.addEventListener("click", () => window.NI_STAGE.canOpenLevel(7, "Hard Listening"));
      el.append(lockNote);
    } else render();
  }
})();

/* Professional English track: interview, office, email, meetings, phone, customers */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const PRO = {
    "Job Interview": [["Tell me about yourself.", "अपने बारे में बताइए।"], ["I have two years of experience in this field.", "मुझे इस क्षेत्र में दो साल का अनुभव है।"], ["My strength is that I learn quickly.", "मेरी ताकत है कि मैं जल्दी सीखता हूँ।"], ["I am looking for long-term growth.", "मैं लंबे समय की तरक्की चाहता हूँ।"], ["Why should we hire you?", "हम आपको क्यों रखें?"], ["I can join immediately.", "मैं तुरंत ज्वाइन कर सकता हूँ।"]],
    "Office / Workplace": [["Could you please review this report?", "क्या आप कृपया यह रिपोर्ट देख सकते हैं?"], ["I will get back to you by tomorrow.", "मैं कल तक आपको जवाब दूँगा।"], ["Let us prioritise the urgent tasks first.", "चलिए पहले ज़रूरी कामों को प्राथमिकता देते हैं।"], ["I need your approval before I proceed.", "आगे बढ़ने से पहले मुझे आपकी मंज़ूरी चाहिए।"], ["The deadline has been extended by two days.", "समय-सीमा दो दिन बढ़ा दी गई है।"], ["Please keep me updated on the progress.", "कृपया प्रगति की जानकारी देते रहिए।"]],
    "Email English": [["I hope you are doing well.", "आशा है आप ठीक होंगे।"], ["Please find the attached document.", "कृपया संलग्न दस्तावेज़ देखें।"], ["I am writing to inform you about the delay.", "मैं आपको देरी के बारे में सूचित करने के लिए लिख रहा हूँ।"], ["Looking forward to your reply.", "आपके जवाब की प्रतीक्षा रहेगी।"], ["Thank you for your time and consideration.", "आपके समय और विचार के लिए धन्यवाद।"], ["Please let me know if you need any further information.", "अगर आपको और जानकारी चाहिए तो कृपया बताइए।"]],
    "Meetings": [["Let us start the meeting.", "चलिए मीटिंग शुरू करते हैं।"], ["Could you please share your screen?", "क्या आप कृपया अपनी स्क्रीन साझा कर सकते हैं?"], ["I agree with that point.", "मैं उस बात से सहमत हूँ।"], ["Let us come back to this topic later.", "चलिए इस विषय पर बाद में आते हैं।"], ["Who will take responsibility for this task?", "इस काम की ज़िम्मेदारी कौन लेगा?"], ["To summarise, we have three action items.", "संक्षेप में, हमारे पास तीन कार्य हैं।"]],
    "Phone Calls (Work)": [["Good morning, how may I help you?", "सुप्रभात, मैं आपकी कैसे मदद कर सकता हूँ?"], ["May I know who is calling?", "क्या मैं जान सकता हूँ कौन बोल रहा है?"], ["Please hold the line for a moment.", "कृपया एक पल लाइन पर रुकिए।"], ["I will transfer your call to the manager.", "मैं आपका कॉल मैनेजर को भेजता हूँ।"], ["Could you please speak a little louder?", "क्या आप कृपया थोड़ा ज़ोर से बोल सकते हैं?"], ["Thank you for calling us.", "हमें कॉल करने के लिए धन्यवाद।"]],
    "Customers": [["Thank you for your patience.", "आपके धैर्य के लिए धन्यवाद।"], ["I understand your concern.", "मैं आपकी चिंता समझता हूँ।"], ["Let me check that for you right away.", "मैं अभी आपके लिए यह देखता हूँ।"], ["We apologise for the inconvenience.", "असुविधा के लिए हम क्षमा चाहते हैं।"], ["Your issue will be resolved within 24 hours.", "आपकी समस्या 24 घंटे के अंदर सुलझ जाएगी।"], ["Is there anything else I can help you with?", "क्या मैं आपकी किसी और चीज़ में मदद कर सकता हूँ?"]]
  };
  const learn = $("#learn");
  if (!learn || $("#professionalEnglish")) return;
  const el = document.createElement("section");
  el.className = "ni-card"; el.id = "professionalEnglish";
  el.innerHTML = `<p class="ni-eyebrow">PROFESSIONAL ENGLISH · JOB AND OFFICE</p>
    <h2>Professional English — from interview to email</h2>
    <p>Alongside daily-life English, learn professional English: job interviews, office conversations, email, meetings, phone calls and customers. Choose a category, listen, speak, then tap Next. This track unlocks after Level 3.</p>`;
  const cats = Object.keys(PRO);
  let cat = cats[0], idx = 0;
  const catRow = document.createElement("div"); catRow.className = "ni-actions";
  const en = document.createElement("p"); en.className = "ni-sentence"; en.style.fontSize = "21px";
  const hi = document.createElement("p"); hi.className = "ni-hindi";
  const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
  const show = () => { const [e, h] = PRO[cat][idx % PRO[cat].length]; en.textContent = e; hi.textContent = h; };
  cats.forEach((c) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn"; b.textContent = c;
    b.addEventListener("click", () => { cat = c; idx = 0; show(); });
    catRow.append(b);
  });
  const row = document.createElement("div"); row.className = "ni-actions";
  const mk = (label, fn, primary) => { const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn" + (primary ? " primary" : ""); b.textContent = label; b.addEventListener("click", fn); return b; };
  row.append(
    mk("🔊 Listen in English", () => window.speak?.(en.textContent, status), true),
    mk("🔊 Hindi meaning", () => window.speakHindi?.(hi.textContent, status)),
    mk("Next sentence →", () => { idx += 1; show(); }, true),
    mk("Practise with the AI tutor →", () => document.querySelector("#niChatFab")?.click())
  );
  el.append(catRow, en, hi, row, status);
  learn.append(el);
  if (window.NI_STAGE && !window.NI_STAGE.professionalUnlocked()) {
    [catRow, en, hi, row].forEach((node) => { node.hidden = true; });
    const lockNote = document.createElement("button");
    lockNote.type = "button"; lockNote.className = "ni-stage-locked-preview";
    lockNote.innerHTML = "<b>🔒 Professional English unlocks after Level 3</b><small>" +
      window.NI_STAGE.requirementText(3) + "</small>";
    lockNote.addEventListener("click", () => window.NI_STAGE.canOpenProfessional());
    el.append(lockNote);
  } else show();
  window.NI_PRO_SENTENCES = Object.values(PRO).flat().length;
})();
