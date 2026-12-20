/* 100NI upgrade-4 — separable content module + renderer.
   Content lives in window.NI_CONTENT so a future app can reuse the same
   lessons without the website UI. Existing progress keys are untouched;
   new keys are additive: 100ni-big-lessons-4-v1, 100ni-bookmarks-v1,
   100ni-last-lesson-v1, 100ni-reminder-v1. All content is original,
   written for Hindi/Hinglish speakers. Lessons are English-first;
   Hindi is used only for meanings and hard explanations. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const speakEn = (text, statusEl) => { if (typeof window.speak === "function") window.speak(text, statusEl || undefined); };
  const speakHi = (text, statusEl) => { if (typeof window.speakHindi === "function") window.speakHindi(text, statusEl || undefined); };
  const activity = (type, label) => { try { window.recordLearningActivity?.(type, label); } catch {} };

  /* Lesson shape (app-reusable data):
     {id,title,level(1-8),topic,formula,en,hi,when,
      examples:[[english,hindi] x8], mistake:[wrong,right],
      quiz:[question,[options],correctIndex,hindiExplanation]} */
  const LESSONS = [
    { id: "pronouns-possessives", title: "Pronouns & Possessives (I, me, my, mine)", level: 1, topic: "Grammar",
      formula: "I/me/my/mine · he/him/his · she/her/hers · we/us/our · they/them/their",
      en: "Pronouns replace names. Use I/he/she/we/they before the verb, me/him/her/us/them after the verb, my/his/her/our/their before a noun, and mine/his/hers/ours/theirs alone.",
      hi: "Verb se pehle I/he/she, verb ke baad me/him/her. My book = meri kitab; This book is mine = ye kitab meri hai.",
      when: "Use these in almost every sentence about people. Say them in pairs: I-me-my-mine, he-him-his, she-her-hers.",
      examples: [["I know him very well.", "मैं उसे बहुत अच्छी तरह जानता हूँ।"], ["She gave me her book.", "उसने मुझे अपनी किताब दी।"], ["This bag is mine.", "यह बैग मेरा है।"], ["Our house is near the station.", "हमारा घर स्टेशन के पास है।"], ["They invited us to dinner.", "उन्होंने हमें खाने पर बुलाया।"], ["His English is better than mine.", "उसकी अंग्रेज़ी मेरी से बेहतर है।"], ["Please call her in the evening.", "कृपया शाम को उसे फ़ोन कीजिए।"], ["We respect our teachers.", "हम अपने शिक्षकों का सम्मान करते हैं।"]],
      mistake: ["Me and my friend went to the market.", "My friend and I went to the market."],
      quiz: ["Choose the correct sentence:", ["Her gave I a pen.", "She gave me a pen.", "She gave mine a pen."], 1, "Verb se pehle she, verb ke baad me aata hai."] },
    { id: "this-that-these-those", title: "this / that / these / those", level: 1, topic: "Grammar",
      formula: "this (near, one) · that (far, one) · these (near, many) · those (far, many)",
      en: "Point with words: this and these for things near you, that and those for things far from you. This/that go with is, these/those go with are.",
      hi: "Paas ki ek cheez this, door ki ek that. Paas ki zyada these, door ki zyada those.",
      when: "Use them while shopping, in class, and whenever you point at things.",
      examples: [["This shirt is very nice.", "यह कमीज़ बहुत अच्छी है।"], ["That building is very tall.", "वह इमारत बहुत ऊँची है।"], ["These shoes are new.", "ये जूते नए हैं।"], ["Those people are waiting for the bus.", "वे लोग बस का इंतज़ार कर रहे हैं।"], ["Is this your phone?", "क्या यह आपका फ़ोन है?"], ["Those days were very happy.", "वे दिन बहुत खुशी के थे।"], ["These sentences are easy.", "ये वाक्य आसान हैं।"], ["That was a good idea.", "वह एक अच्छा विचार था।"]],
      mistake: ["These is my book.", "This is my book."],
      quiz: ["___ shoes are new. (near you, many)", ["This", "These", "That"], 1, "Paas ki zyada cheezon ke liye these + are."] },
    { id: "plurals-countable", title: "Plurals & Countable Nouns", level: 1, topic: "Grammar",
      formula: "book→books · box→boxes · city→cities · child→children · information/water = no plural",
      en: "Most nouns add -s. After s, x, ch, sh add -es. Consonant + y becomes -ies. Some are irregular: child-children, man-men, tooth-teeth. Uncountable nouns like water, information, advice and furniture never take -s or a/an.",
      hi: "Information, advice, furniture me kabhi s nahi lagta aur a/an bhi nahi. Ek tukda kehna ho to a piece of advice.",
      when: "Use plurals whenever you talk about more than one thing — shopping, family, work, everything.",
      examples: [["I have two children.", "मेरे दो बच्चे हैं।"], ["These boxes are heavy.", "ये डिब्बे भारी हैं।"], ["She gave me some useful advice.", "उसने मुझे कुछ उपयोगी सलाह दी।"], ["We need more information.", "हमें और जानकारी चाहिए।"], ["My teeth hurt today.", "आज मेरे दाँतों में दर्द है।"], ["There are many cities in India.", "भारत में कई शहर हैं।"], ["Please drink some water.", "कृपया कुछ पानी पीजिए।"], ["The furniture in this room is new.", "इस कमरे का फ़र्नीचर नया है।"]],
      mistake: ["I need some informations.", "I need some information."],
      quiz: ["Choose the correct sentence:", ["She gave me an advice.", "She gave me some advice.", "She gave me advices."], 1, "Advice uncountable hai — an ya s nahi lagta."] },
    { id: "some-any-much-many", title: "some / any / much / many / a lot of", level: 2, topic: "Grammar",
      formula: "some (positive/offer) · any (negative/question) · many + countable · much + uncountable",
      en: "Use some in positive sentences and offers, any in negatives and most questions. Many goes with things you can count, much with things you cannot. A lot of works with both in positive sentences.",
      hi: "Gin sakte ho to many (many books), gin nahi sakte to much (much time). Nahi wale sentence me any.",
      when: "Use these for quantity in shopping, cooking, work and daily talk.",
      examples: [["I have some money.", "मेरे पास कुछ पैसे हैं।"], ["Do you have any questions?", "क्या आपके कोई सवाल हैं?"], ["We do not have much time.", "हमारे पास ज़्यादा समय नहीं है।"], ["How many people are coming?", "कितने लोग आ रहे हैं?"], ["Would you like some tea?", "क्या आप चाय लेंगे?"], ["There are a lot of students here.", "यहाँ बहुत सारे छात्र हैं।"], ["She does not eat much rice.", "वह ज़्यादा चावल नहीं खाती।"], ["I did not see any shops open.", "मुझे कोई दुकान खुली नहीं दिखी।"]],
      mistake: ["How much people came?", "How many people came?"],
      quiz: ["We do not have ___ time.", ["many", "much", "some"], 1, "Time gin nahi sakte, isliye much."] },
    { id: "there-is-are-place", title: "there is / there are + Place Prepositions", level: 2, topic: "Grammar",
      formula: "There is + one · There are + many · next to / opposite / between / behind / in front of",
      en: "Start with there is/are to say something exists. Then say where: next to, opposite, between, behind, in front of, near, far from. The verb matches the first noun after it.",
      hi: "Koi cheez hai batane ke liye there is/are. Jagah batane ke liye next to (bagal me), opposite (saamne), between (beech me).",
      when: "Use this to describe your home, your street, your office, and to give directions.",
      examples: [["There is a bank next to my house.", "मेरे घर के बगल में एक बैंक है।"], ["There are three rooms in this flat.", "इस फ्लैट में तीन कमरे हैं।"], ["The shop is opposite the station.", "दुकान स्टेशन के सामने है।"], ["There is a park between the school and the market.", "स्कूल और बाज़ार के बीच एक पार्क है।"], ["My bike is behind the gate.", "मेरी बाइक गेट के पीछे है।"], ["There are many trees in front of our house.", "हमारे घर के सामने बहुत पेड़ हैं।"], ["Is there a hospital near here?", "क्या यहाँ पास में अस्पताल है?"], ["There was a big crowd at the station.", "स्टेशन पर भारी भीड़ थी।"]],
      mistake: ["There is many people here.", "There are many people here."],
      quiz: ["___ two banks near my home.", ["There is", "There are", "There be"], 1, "Two banks zyada hain, isliye there are."] },
    { id: "frequency-word-order", title: "Adverbs of Frequency & Word Order", level: 2, topic: "Grammar",
      formula: "always/usually/often/sometimes/never + main verb · be + always/usually",
      en: "Frequency adverbs go before the main verb but after be: I always wake up early. She is always late. Put time words at the end: I study English every evening.",
      hi: "Always/usually verb se pehle, lekin is/are ke baad. Samay wale shabd sentence ke aakhir me.",
      when: "Use this to talk about habits and routines naturally.",
      examples: [["I always wake up at six.", "मैं हमेशा छह बजे उठता हूँ।"], ["She is usually on time.", "वह आमतौर पर समय पर होती है।"], ["We often eat together.", "हम अक्सर साथ खाते हैं।"], ["He never drinks coffee.", "वह कभी कॉफ़ी नहीं पीता।"], ["They sometimes visit our village.", "वे कभी-कभी हमारे गाँव आते हैं।"], ["I practise English every day.", "मैं रोज़ अंग्रेज़ी का अभ्यास करता हूँ।"], ["She rarely makes mistakes.", "वह शायद ही गलती करती है।"], ["You are always so helpful.", "आप हमेशा इतने मददगार होते हैं।"]],
      mistake: ["I wake up always early.", "I always wake up early."],
      quiz: ["Choose the correct sentence:", ["She always is late.", "She is always late.", "Always she is late."], 1, "Is/are ke baad always aata hai."] },
    { id: "present-continuous-vs-simple", title: "Present Continuous vs Simple Present", level: 3, topic: "Grammar",
      formula: "every day → simple present · now/today/this week → am/is/are + verb-ing",
      en: "Simple present is for habits and facts. Present continuous is for now, temporary situations and changing trends. State verbs like know, like, want and believe do not usually take -ing.",
      hi: "Roz ka kaam simple present, abhi ya kuch din ka kaam continuous. I am knowing galat hai — I know sahi hai.",
      when: "Use this difference to sound natural about routines versus what is happening now.",
      examples: [["I work in a shop, but today I am resting at home.", "मैं दुकान में काम करता हूँ, लेकिन आज घर पर आराम कर रहा हूँ।"], ["She usually cooks, but she is eating out today.", "वह आमतौर पर खाना बनाती है, लेकिन आज बाहर खा रही है।"], ["Prices are rising quickly these days.", "इन दिनों कीमतें तेज़ी से बढ़ रही हैं।"], ["I know the answer.", "मुझे जवाब पता है।"], ["He is learning to drive this month.", "वह इस महीने गाड़ी चलाना सीख रहा है।"], ["Water boils at 100 degrees.", "पानी 100 डिग्री पर उबलता है।"], ["They are staying with us for a week.", "वे एक हफ़्ते हमारे साथ रह रहे हैं।"], ["I want some water, please.", "मुझे कुछ पानी चाहिए, कृपया।"]],
      mistake: ["I am knowing him for years.", "I have known him for years."],
      quiz: ["Look! The baby ___ .", ["sleeps", "is sleeping", "sleep"], 1, "Abhi ho raha hai, isliye is sleeping."] },
    { id: "past-continuous", title: "Past Continuous (was/were + verb-ing)", level: 3, topic: "Grammar",
      formula: "was/were + verb-ing · When/While + past continuous, simple past interrupts",
      en: "Past continuous shows a longer action in progress at a past moment. A short simple-past action often interrupts it: I was cooking when he called. While shows two long actions together.",
      hi: "Beete samay me chal raha lamba kaam was/were + ing. Beech me chhota kaam simple past me.",
      when: "Use it to tell stories about yesterday and explain what you were doing at a time.",
      examples: [["I was cooking when he called.", "जब उसने फ़ोन किया, मैं खाना बना रहा था।"], ["They were playing cricket at five.", "वे पाँच बजे क्रिकेट खेल रहे थे।"], ["While she was studying, I was cleaning the room.", "जब वह पढ़ रही थी, मैं कमरा साफ़ कर रहा था।"], ["It was raining all morning.", "पूरी सुबह बारिश हो रही थी।"], ["What were you doing last night?", "कल रात आप क्या कर रहे थे?"], ["He was driving when the accident happened.", "जब दुर्घटना हुई, वह गाड़ी चला रहा था।"], ["We were waiting for the bus for an hour.", "हम एक घंटे से बस का इंतज़ार कर रहे थे।"], ["The children were sleeping, so we spoke quietly.", "बच्चे सो रहे थे, इसलिए हमने धीरे बात की।"]],
      mistake: ["I was cook when he called.", "I was cooking when he called."],
      quiz: ["I ___ TV when the power went out.", ["watch", "was watching", "am watching"], 1, "Beeta hua chal raha kaam: was watching."] },
    { id: "phrasal-verbs-daily", title: "Phrasal Verbs for Daily Life", level: 3, topic: "Speaking",
      formula: "wake up · get up · turn on/off · pick up · look for · run out of · put on · take off",
      en: "Phrasal verbs are verb + small word, and the meaning changes completely. Native speakers use them all day. Learn them as full chunks with a picture in your mind, not word by word.",
      hi: "Phrasal verb ko pura ek saath yaad karo. Look for = dhoondhna, run out of = khatam ho jana.",
      when: "Use these at home, at work and in every daily conversation — they make you sound natural.",
      examples: [["Please turn off the light.", "कृपया लाइट बंद कर दीजिए।"], ["I am looking for my keys.", "मैं अपनी चाबियाँ ढूँढ रहा हूँ।"], ["We have run out of sugar.", "हमारी चीनी खत्म हो गई है।"], ["Pick up the phone, please.", "कृपया फ़ोन उठाइए।"], ["Put on your jacket, it is cold.", "अपनी जैकेट पहन लो, ठंड है।"], ["The plane took off on time.", "हवाई जहाज़ समय पर उड़ा।"], ["Wake up, it is already seven.", "उठ जाओ, सात बज चुके हैं।"], ["Could you fill in this form?", "क्या आप यह फ़ॉर्म भर सकते हैं?"]],
      mistake: ["I am looking my keys.", "I am looking for my keys."],
      quiz: ["We have ___ milk. Please buy some.", ["run out of", "looked for", "turned on"], 0, "Run out of matlab khatam ho jana."] },
    { id: "present-perfect-continuous", title: "Present Perfect Continuous (have been + verb-ing)", level: 4, topic: "Grammar",
      formula: "have/has been + verb-ing + for/since",
      en: "Use it for an action that started in the past and is still going on, especially to show duration: I have been learning English for six months. It also explains a present result: I am tired because I have been working.",
      hi: "Jo kaam pehle shuru hua aur abhi chal raha hai, uski lambai batane ke liye have been + ing.",
      when: "Use it for learning, waiting, working and living somewhere — with for and since.",
      examples: [["I have been learning English for six months.", "मैं छह महीने से अंग्रेज़ी सीख रहा हूँ।"], ["She has been working here since 2022.", "वह 2022 से यहाँ काम कर रही है।"], ["We have been waiting for an hour.", "हम एक घंटे से इंतज़ार कर रहे हैं।"], ["It has been raining since morning.", "सुबह से बारिश हो रही है।"], ["He is tired because he has been driving all day.", "वह थका है क्योंकि वह पूरे दिन गाड़ी चला रहा है।"], ["How long have you been living here?", "आप यहाँ कब से रह रहे हैं?"], ["They have been practising since January.", "वे जनवरी से अभ्यास कर रहे हैं।"], ["I have been trying to call you.", "मैं आपको फ़ोन करने की कोशिश कर रहा हूँ।"]],
      mistake: ["I am learning English since six months.", "I have been learning English for six months."],
      quiz: ["She ___ here since 2022.", ["works", "has been working", "is work"], 1, "Since ke saath have/has been + ing."] },
    { id: "modals-obligation-permission", title: "Modals: must, have to, should, may, might", level: 4, topic: "Grammar",
      formula: "must/have to = necessity · should = advice · may = permission/possibility · might = small possibility",
      en: "Must is a strong rule from the speaker, have to comes from outside. Must not means it is forbidden; do not have to means it is not necessary. Should gives advice. May asks permission politely; might shows a weaker possibility than may.",
      hi: "Must not = bilkul mana hai. Do not have to = zaruri nahi hai. Ye farak bohot important hai.",
      when: "Use modals for rules at work, advice to friends, permission and guessing about the future.",
      examples: [["You must wear a helmet.", "आपको हेलमेट पहनना ही होगा।"], ["I have to leave early today.", "मुझे आज जल्दी निकलना है।"], ["You must not smoke here.", "यहाँ धूम्रपान बिल्कुल मना है।"], ["You do not have to come tomorrow.", "आपको कल आना ज़रूरी नहीं है।"], ["You should rest for a day.", "आपको एक दिन आराम करना चाहिए।"], ["May I come in?", "क्या मैं अंदर आ सकता हूँ?"], ["It may rain in the evening.", "शाम को बारिश हो सकती है।"], ["He might be late today.", "वह आज देर से आ सकता है।"]],
      mistake: ["You must to wear a helmet.", "You must wear a helmet."],
      quiz: ["You ___ smoke in the hospital. It is forbidden.", ["do not have to", "must not", "might not"], 1, "Mana hai to must not."] },
    { id: "question-tags", title: "Question Tags (isn't it? don't you?)", level: 4, topic: "Speaking",
      formula: "positive sentence + negative tag · negative sentence + positive tag",
      en: "Question tags check agreement and keep conversation friendly. Copy the helping verb: You are ready, aren't you? She speaks English, doesn't she? The tag is always opposite: positive becomes negative and negative becomes positive.",
      hi: "Sentence positive to tag negative, sentence negative to tag positive. Helping verb wahi dohrao.",
      when: "Use tags in friendly conversation to invite the other person to agree.",
      examples: [["You are from Delhi, aren't you?", "आप दिल्ली से हैं, है ना?"], ["She speaks English well, doesn't she?", "वह अच्छी अंग्रेज़ी बोलती है, है ना?"], ["It is very hot today, isn't it?", "आज बहुत गर्मी है, है ना?"], ["You do not like coffee, do you?", "आपको कॉफ़ी पसंद नहीं है, है ना?"], ["They will come tomorrow, won't they?", "वे कल आएंगे, है ना?"], ["He can drive, can't he?", "वह गाड़ी चला सकता है, है ना?"], ["We have met before, haven't we?", "हम पहले मिल चुके हैं, है ना?"], ["You were busy yesterday, weren't you?", "आप कल व्यस्त थे, है ना?"]],
      mistake: ["You are ready, isn't it?", "You are ready, aren't you?"],
      quiz: ["She can swim, ___?", ["can't she", "isn't she", "doesn't she"], 0, "Can ka tag can't she hoga."] },
    { id: "second-conditional", title: "Second Conditional (If I were rich...)", level: 5, topic: "Grammar",
      formula: "If + past simple, would + verb · If I were you, I would...",
      en: "The second conditional imagines an unreal present or future: If I had more time, I would travel. Use were for all persons in careful English: If I were you. It is also the polite way to give advice.",
      hi: "Kalpana wali baat: agar aisa hota to... If ke baad past, dusri taraf would.",
      when: "Use it for dreams, imagination and gentle advice.",
      examples: [["If I were rich, I would travel the world.", "अगर मैं अमीर होता, तो दुनिया घूमता।"], ["If I were you, I would practise daily.", "अगर मैं आपकी जगह होता, तो रोज़ अभ्यास करता।"], ["She would help us if she had time.", "अगर उसके पास समय होता, तो वह हमारी मदद करती।"], ["If we lived near the station, life would be easier.", "अगर हम स्टेशन के पास रहते, तो जीवन आसान होता।"], ["What would you do if you won a prize?", "अगर आप इनाम जीतते तो क्या करते?"], ["If he spoke slowly, I would understand him.", "अगर वह धीरे बोलता, तो मैं उसे समझ जाता।"], ["I would buy a house if prices were lower.", "अगर कीमतें कम होतीं, तो मैं घर खरीदता।"], ["If it did not rain so much, we would play outside.", "अगर इतनी बारिश न होती, तो हम बाहर खेलते।"]],
      mistake: ["If I will be rich, I would travel.", "If I were rich, I would travel."],
      quiz: ["If I ___ you, I would rest.", ["am", "were", "will be"], 1, "Kalpana me If I were you kehte hain."] },
    { id: "gerund-vs-infinitive", title: "Gerund vs Infinitive (enjoy doing / want to do)", level: 5, topic: "Grammar",
      formula: "enjoy/finish/avoid + verb-ing · want/decide/hope + to + verb · stop to do ≠ stop doing",
      en: "Some verbs take -ing: enjoy, finish, avoid, keep, mind. Others take to + verb: want, decide, hope, promise, learn. Stop doing means quit; stop to do means pause in order to do something else.",
      hi: "Enjoy ke baad ing, want ke baad to. Ye jodiyan yaad karni padti hain, pattern dekh kar seekho.",
      when: "Use the right partner verb in daily and professional sentences.",
      examples: [["I enjoy learning English.", "मुझे अंग्रेज़ी सीखना अच्छा लगता है।"], ["She decided to change her job.", "उसने नौकरी बदलने का फैसला किया।"], ["Please finish writing the report.", "कृपया रिपोर्ट लिखना पूरा कीजिए।"], ["We hope to visit you soon.", "हम जल्द आपसे मिलने की आशा करते हैं।"], ["Avoid making the same mistake.", "वही गलती दोहराने से बचिए।"], ["He promised to help me.", "उसने मेरी मदद का वादा किया।"], ["Keep practising every day.", "रोज़ अभ्यास करते रहिए।"], ["I stopped to drink some water.", "मैं पानी पीने के लिए रुका।"]],
      mistake: ["I enjoy to learn English.", "I enjoy learning English."],
      quiz: ["She decided ___ a new course.", ["joining", "to join", "join"], 1, "Decide ke baad to + verb."] },
    { id: "relative-clauses", title: "Relative Clauses (who / which / that / where)", level: 5, topic: "Grammar",
      formula: "person + who · thing + which/that · place + where · whose = possession",
      en: "Relative clauses join two sentences into one smooth sentence. Who is for people, which/that for things, where for places, whose for possession. This is how short sentences become confident, longer English.",
      hi: "Do chhote sentence jodne ke liye who/which/where. Aadmi ke liye who, cheez ke liye which.",
      when: "Use them to describe people, jobs, places and things without stopping.",
      examples: [["The man who called you is my uncle.", "जिस आदमी ने आपको फ़ोन किया, वह मेरे चाचा हैं।"], ["This is the book that changed my life.", "यह वह किताब है जिसने मेरी ज़िंदगी बदल दी।"], ["The city where I was born is small.", "जिस शहर में मेरा जन्म हुआ, वह छोटा है।"], ["She is the teacher whose classes are famous.", "वह वह शिक्षिका हैं जिनकी कक्षाएँ प्रसिद्ध हैं।"], ["I need a phone which has a good camera.", "मुझे ऐसा फ़ोन चाहिए जिसमें अच्छा कैमरा हो।"], ["People who practise daily improve fast.", "जो लोग रोज़ अभ्यास करते हैं, वे तेज़ी से बेहतर होते हैं।"], ["This is the office where I work.", "यह वह कार्यालय है जहाँ मैं काम करता हूँ।"], ["The train which leaves at six is faster.", "जो ट्रेन छह बजे जाती है, वह तेज़ है।"]],
      mistake: ["The man which called you is my uncle.", "The man who called you is my uncle."],
      quiz: ["The woman ___ helped me was kind.", ["which", "who", "where"], 1, "Aadmi ke liye who."] },
    { id: "professional-email", title: "Professional Email English", level: 5, topic: "Professional",
      formula: "Subject → Dear... → purpose line → details → polite closing (Best regards)",
      en: "A good work email is short and clear: a clear subject, a polite greeting, one line saying why you are writing, short details, one clear request, and a polite closing. Avoid slang, avoid ALL CAPS, and always re-read before sending.",
      hi: "Email chhota aur saaf rakho. Pehli line me maksad, aakhir me ek saaf request.",
      when: "Use this structure for job applications, leave requests, updates and follow-ups.",
      examples: [["I am writing to apply for the supervisor position.", "मैं सुपरवाइज़र पद के लिए आवेदन करने के लिए लिख रहा हूँ।"], ["Please find my resume attached.", "कृपया मेरा रिज़्यूमे संलग्न देखें।"], ["I would like to request leave on Friday.", "मैं शुक्रवार को छुट्टी का अनुरोध करना चाहता हूँ।"], ["Thank you for your reply.", "आपके जवाब के लिए धन्यवाद।"], ["Could you please confirm the meeting time?", "क्या आप कृपया मीटिंग का समय पक्का कर सकते हैं?"], ["I apologise for the delay.", "देरी के लिए मैं क्षमा चाहता हूँ।"], ["Please let me know if you need any further information.", "अगर आपको और जानकारी चाहिए तो कृपया बताइए।"], ["Looking forward to hearing from you.", "आपके जवाब की प्रतीक्षा रहेगी।"]],
      mistake: ["Send me the report fastly.", "Could you please send me the report today?"],
      quiz: ["Which opening is most professional?", ["Hey, listen to me.", "Dear Sir, I am writing to apply for this position.", "Yo, give me the job."], 1, "Professional email me Dear aur maksad saaf likhte hain."] },
    { id: "interview-answers", title: "Job Interview Answers (Tell me about yourself)", level: 5, topic: "Professional",
      formula: "Present → Past experience → Future goal · STAR: Situation, Task, Action, Result",
      en: "Answer in structure, not in fear. For Tell me about yourself: who you are now, your experience, and your goal. For experience questions use STAR: the Situation, your Task, the Action you took, and the Result. Keep answers honest and under two minutes.",
      hi: "Jawab ka dhancha yaad rakho: abhi kya ho, pehle kya kiya, aage kya chahte ho. Sach bolo, bada mat bano.",
      when: "Use this in every interview, phone screening and introduction.",
      examples: [["I have two years of experience in warehouse work.", "मुझे गोदाम के काम का दो साल का अनुभव है।"], ["I am a quick learner and a team player.", "मैं जल्दी सीखता हूँ और टीम के साथ काम करता हूँ।"], ["In my last job, I handled packing and scanning.", "पिछली नौकरी में मैं पैकिंग और स्कैनिंग संभालता था।"], ["I want to grow with a stable company.", "मैं एक स्थिर कंपनी के साथ आगे बढ़ना चाहता हूँ।"], ["My strength is that I stay calm under pressure.", "मेरी ताकत है कि मैं दबाव में शांत रहता हूँ।"], ["I am improving my English every day.", "मैं रोज़ अपनी अंग्रेज़ी बेहतर कर रहा हूँ।"], ["I can join immediately.", "मैं तुरंत काम शुरू कर सकता हूँ।"], ["Thank you for giving me this opportunity.", "मुझे यह अवसर देने के लिए धन्यवाद।"]],
      mistake: ["Myself Rahul, I am from Delhi side.", "I am Rahul, and I am from Delhi."],
      quiz: ["Best start to 'Tell me about yourself':", ["Myself is a hard worker only.", "I have two years of experience, and I am looking for a stable role.", "My hobby is sleeping and mobile."], 1, "Anubhav aur maksad — yahi interview ka sahi dhancha hai."] },
    { id: "third-conditional-wish", title: "Third Conditional & Wish (If I had known...)", level: 6, topic: "Grammar",
      formula: "If + had + past participle, would have + past participle · I wish I had...",
      en: "The third conditional talks about an unreal past — something that did not happen. If I had studied, I would have passed. I wish I had... shows regret about the past. I wish I could... is about present ability.",
      hi: "Beeta hua kal jo hua hi nahi, uski kalpana. Kaash maine padha hota — I wish I had studied.",
      when: "Use it for regrets, lessons from mistakes and explaining what could have been.",
      examples: [["If I had known, I would have helped you.", "अगर मुझे पता होता, तो मैंने आपकी मदद की होती।"], ["If we had left early, we would have caught the train.", "अगर हम जल्दी निकलते, तो ट्रेन पकड़ लेते।"], ["I wish I had started English earlier.", "काश मैंने अंग्रेज़ी पहले शुरू की होती।"], ["She would have called if she had your number.", "अगर उसके पास आपका नंबर होता, तो उसने फ़ोन किया होता।"], ["If you had listened, you would not have made this mistake.", "अगर आपने सुना होता, तो यह गलती न होती।"], ["I wish I could speak fluently.", "काश मैं धाराप्रवाह बोल पाता।"], ["Had we checked the map, we would not have got lost.", "अगर हमने नक्शा देखा होता, तो हम खोए न होते।"], ["He wishes he had saved more money.", "वह चाहता है कि काश उसने ज़्यादा पैसे बचाए होते।"]],
      mistake: ["If I would have known, I helped you.", "If I had known, I would have helped you."],
      quiz: ["If she had studied, she ___ the exam.", ["would pass", "would have passed", "will pass"], 1, "Beeti kalpana me would have + past participle."] }
,
    { id: "passive-advanced", title: "Advanced Passive (has been done / will be done)", level: 6, topic: "Grammar",
      formula: "has/have been + participle · will be + participle · must be + participle · is being + participle",
      en: "The passive works in every tense: the work has been completed, the report will be sent, the form must be filled, the road is being repaired. Formal and professional English uses the passive when the doer is unknown or unimportant.",
      hi: "Har tense me passive banta hai. Kaam important ho, karne wala nahi, to passive use karo.",
      when: "Use it in office updates, news, notices and formal writing.",
      examples: [["The report has been completed.", "रिपोर्ट पूरी कर ली गई है।"], ["The email will be sent today.", "ईमेल आज भेजा जाएगा।"], ["This form must be filled carefully.", "यह फ़ॉर्म सावधानी से भरा जाना चाहिए।"], ["The road is being repaired.", "सड़क की मरम्मत हो रही है।"], ["English is spoken in many countries.", "कई देशों में अंग्रेज़ी बोली जाती है।"], ["The meeting was postponed to Monday.", "मीटिंग सोमवार तक टाल दी गई।"], ["Your application has been received.", "आपका आवेदन मिल गया है।"], ["The work should be finished by Friday.", "काम शुक्रवार तक पूरा हो जाना चाहिए।"]],
      mistake: ["The report has completed by me.", "The report has been completed."],
      quiz: ["The road ___ repaired right now.", ["is being", "has being", "is be"], 0, "Abhi ho raha passive: is being + participle."] },
    { id: "reported-questions-commands", title: "Reported Questions & Commands", level: 6, topic: "Grammar",
      formula: "He asked if/whether... · He asked where... · She told me to... / asked me not to...",
      en: "Reported yes/no questions use if or whether and statement word order: He asked if I was ready. Wh-questions keep the question word but lose inversion. Commands use told/asked + person + to + verb.",
      hi: "Sawaal dohrane par ulta order khatam ho jata hai. He asked where I lived — where did I live nahi.",
      when: "Use it to report interviews, instructions and conversations accurately.",
      examples: [["He asked if I was ready.", "उसने पूछा कि क्या मैं तैयार हूँ।"], ["She asked where I lived.", "उसने पूछा कि मैं कहाँ रहता हूँ।"], ["The manager told us to finish early.", "प्रबंधक ने हमें जल्दी खत्म करने को कहा।"], ["He asked me not to be late.", "उसने मुझसे देर न करने को कहा।"], ["They asked whether the shop was open.", "उन्होंने पूछा कि क्या दुकान खुली है।"], ["She asked how much the ticket cost.", "उसने पूछा कि टिकट कितने का है।"], ["The teacher told the students to listen carefully.", "शिक्षक ने छात्रों को ध्यान से सुनने को कहा।"], ["He asked when the train would arrive.", "उसने पूछा कि ट्रेन कब आएगी।"]],
      mistake: ["He asked where did I live.", "He asked where I lived."],
      quiz: ["She asked ___ I was busy.", ["that", "if", "do"], 1, "Haan/na sawaal dohrane par if lagta hai."] },
    { id: "meeting-english", title: "Meeting English (agree, disagree, clarify)", level: 6, topic: "Professional",
      formula: "In my opinion... · I agree, however... · Could you clarify...? · Let us decide...",
      en: "In meetings, be clear and polite. Give your opinion with a reason, agree partly before you disagree, ask for clarification without fear, and summarise decisions at the end. Short clear sentences beat long confused ones.",
      hi: "Meeting me raay do, wajah do. Asahmati vinamr rakho: I agree, however...",
      when: "Use these lines in team meetings, supervisor talks and group discussions.",
      examples: [["In my opinion, we should start with the urgent work.", "मेरी राय में, हमें ज़रूरी काम से शुरुआत करनी चाहिए।"], ["I agree with you, however we need more time.", "मैं आपसे सहमत हूँ, हालाँकि हमें और समय चाहिए।"], ["Could you please clarify that point?", "क्या आप कृपया वह बात स्पष्ट कर सकते हैं?"], ["Let us decide the deadline today.", "चलिए आज समय-सीमा तय करते हैं।"], ["I will take responsibility for this task.", "मैं इस काम की ज़िम्मेदारी लूँगा।"], ["Can we move to the next point?", "क्या हम अगले मुद्दे पर चल सकते हैं?"], ["To summarise, we will finish by Friday.", "सारांश यह है कि हम शुक्रवार तक पूरा करेंगे।"], ["Does anyone have any questions?", "क्या किसी के कोई सवाल हैं?"]],
      mistake: ["Your idea is fully wrong.", "I see your point, but I have a different suggestion."],
      quiz: ["Most polite disagreement:", ["You are wrong, stop.", "I agree partly, however I suggest another way.", "No no no."], 1, "Pehle sahmati, phir vinamr asahmati — yahi professional tareeka hai."] },
    { id: "modal-perfects", title: "Modal Perfects (should have / must have / could have)", level: 7, topic: "Grammar",
      formula: "should have + participle (regret) · must have (sure guess) · could have (missed chance) · might have (possible)",
      en: "Modal perfects judge the past. Should have shows regret or criticism, must have shows a confident deduction, could have shows a missed opportunity, and might have shows a possibility. The structure never changes: modal + have + past participle.",
      hi: "Beete kaam par raay: should have = karna chahiye tha, must have = pakka hua hoga.",
      when: "Use them to explain mistakes, guess past events and speak like an advanced learner.",
      examples: [["You should have called me.", "आपको मुझे फ़ोन करना चाहिए था।"], ["He must have left early.", "वह ज़रूर जल्दी निकल गया होगा।"], ["We could have won the match.", "हम मैच जीत सकते थे।"], ["She might have forgotten the meeting.", "वह मीटिंग भूल गई होगी शायद।"], ["I should not have spoken so rudely.", "मुझे इतनी बेरुखी से नहीं बोलना चाहिए था।"], ["They must have been very tired.", "वे ज़रूर बहुत थके होंगे।"], ["You could have asked for help.", "आप मदद माँग सकते थे।"], ["It might have rained last night.", "कल रात बारिश हुई होगी शायद।"]],
      mistake: ["You should have call me.", "You should have called me."],
      quiz: ["The ground is wet. It ___ rained.", ["should have", "must have", "would have to"], 1, "Pakka andaza: must have."] },
    { id: "causative-used-to", title: "Causative & Used To (get it done / be used to)", level: 7, topic: "Grammar",
      formula: "have/get + thing + participle · used to + verb (past habit) · be used to + verb-ing (accustomed)",
      en: "Have/get something done means someone else does it for you: I got my phone repaired. Used to shows a past habit that stopped. Be used to + -ing means you are accustomed now. Get used to shows the process of becoming accustomed.",
      hi: "Kaam kisi aur se karwana: get it done. Purani aadat: used to. Aadat pad gayi: be used to.",
      when: "Use these for services, repairs, old habits and adjusting to a new place or job.",
      examples: [["I got my phone repaired yesterday.", "मैंने कल अपना फ़ोन ठीक करवाया।"], ["We had our house painted last year.", "हमने पिछले साल अपना घर रंगवाया।"], ["I used to play cricket every day.", "मैं रोज़ क्रिकेट खेला करता था।"], ["She used to live in a village.", "वह गाँव में रहा करती थी।"], ["I am used to waking up early now.", "अब मुझे जल्दी उठने की आदत है।"], ["He is getting used to the new job.", "उसे नई नौकरी की आदत पड़ रही है।"], ["Please get this form signed.", "कृपया इस फ़ॉर्म पर हस्ताक्षर करवा लीजिए।"], ["They had the car washed.", "उन्होंने गाड़ी धुलवाई।"]],
      mistake: ["I am used to wake up early.", "I am used to waking up early."],
      quiz: ["I ___ play football daily, but now I do not.", ["am used to", "used to", "get used to"], 1, "Band ho chuki purani aadat: used to."] },
    { id: "advanced-connectors", title: "Advanced Connectors (despite, however, therefore)", level: 7, topic: "Grammar",
      formula: "despite/in spite of + noun/-ing · although + sentence · however/therefore + comma",
      en: "Despite and in spite of take a noun or -ing, never a full sentence. Although takes a full sentence. However shows contrast between sentences, therefore shows result, furthermore adds a point. These connectors are the secret of formal, high-level English.",
      hi: "Despite ke baad sentence nahi, noun ya ing. Although ke baad pura sentence.",
      when: "Use them in essays, formal emails, presentations and advanced speaking.",
      examples: [["Despite the rain, we went out.", "बारिश के बावजूद हम बाहर गए।"], ["In spite of working hard, he failed.", "मेहनत के बावजूद वह असफल रहा।"], ["Although he was tired, he finished the work.", "हालाँकि वह थका था, उसने काम पूरा किया।"], ["The plan was risky; however, it succeeded.", "योजना जोखिम भरी थी; फिर भी सफल हुई।"], ["Prices rose; therefore, people bought less.", "कीमतें बढ़ीं; इसलिए लोगों ने कम खरीदा।"], ["Furthermore, this method saves time.", "इसके अलावा, यह तरीका समय बचाता है।"], ["Despite being new, she performed well.", "नई होने के बावजूद उसने अच्छा प्रदर्शन किया।"], ["He studied hard; consequently, he passed easily.", "उसने मेहनत से पढ़ाई की; परिणामस्वरूप आसानी से पास हुआ।"]],
      mistake: ["Despite he was tired, he worked.", "Despite being tired, he worked."],
      quiz: ["___ the traffic, we reached on time.", ["Despite", "Although", "Because"], 0, "Traffic noun hai, isliye despite."] },
    { id: "inversion-cleft", title: "Inversion & Cleft Sentences (Rarely do we... / It was... that)", level: 8, topic: "Grammar",
      formula: "Rarely/Never/Only + helping verb + subject · It was X that... · What I need is...",
      en: "Advanced English moves helping verbs for emphasis: Rarely do we get such a chance. Only by practising can you improve. Cleft sentences highlight one part: It was hard work that made him successful. What I need is more practice.",
      hi: "Zor dene ke liye shabd aage aur helping verb pehle. Ye expert level ki pehchan hai.",
      when: "Use sparingly in speeches, essays and formal presentations for strong effect.",
      examples: [["Rarely do we get such an opportunity.", "ऐसा अवसर हमें शायद ही मिलता है।"], ["Never have I seen such a crowd.", "मैंने ऐसी भीड़ कभी नहीं देखी।"], ["Only by practising daily can you master English.", "रोज़ अभ्यास करके ही आप अंग्रेज़ी में महारत पा सकते हैं।"], ["It was hard work that made him successful.", "मेहनत ने ही उसे सफल बनाया।"], ["What I need is more speaking practice.", "मुझे और बोलने का अभ्यास चाहिए।"], ["Hardly had we arrived when it started raining.", "हम पहुँचे ही थे कि बारिश शुरू हो गई।"], ["Not only did she pass, but she also topped the class.", "वह न केवल पास हुई, बल्कि कक्षा में प्रथम भी आई।"], ["Little did I know that this day would change my life.", "मुझे बिल्कुल नहीं पता था कि यह दिन मेरी ज़िंदगी बदल देगा।"]],
      mistake: ["Rarely we get such a chance.", "Rarely do we get such a chance."],
      quiz: ["Never ___ such a beautiful place.", ["I have seen", "have I seen", "I seen"], 1, "Never ke baad helping verb pehle: have I seen."] },
    { id: "subjunctive-formal", title: "Subjunctive & Formal English (I suggest that he be...)", level: 8, topic: "Professional",
      formula: "suggest/insist/demand that + subject + base verb · It is essential that...",
      en: "Formal English uses the base verb after suggest, insist, demand, recommend and it is essential that: I suggest that he be present. The manager demanded that the report be submitted. This structure appears in official letters, reports and high-level exams.",
      hi: "Formal English me suggest/insist ke baad verb apne pehle roop me rehta hai: that he be present.",
      when: "Use it in official emails, reports, proposals and formal meetings.",
      examples: [["I suggest that he be present at the meeting.", "मेरा सुझाव है कि वह मीटिंग में उपस्थित रहे।"], ["The manager demanded that the report be submitted today.", "प्रबंधक ने माँग की कि रिपोर्ट आज जमा की जाए।"], ["It is essential that everyone arrive on time.", "यह आवश्यक है कि सब समय पर पहुँचें।"], ["We recommend that the plan be reviewed.", "हम सिफ़ारिश करते हैं कि योजना की समीक्षा की जाए।"], ["She insisted that I take rest.", "उसने ज़ोर दिया कि मैं आराम करूँ।"], ["It is important that he understand the rules.", "यह ज़रूरी है कि वह नियम समझे।"], ["The committee proposed that fees be reduced.", "समिति ने प्रस्ताव दिया कि शुल्क कम किया जाए।"], ["I request that my application be considered.", "मेरा अनुरोध है कि मेरे आवेदन पर विचार किया जाए।"]],
      mistake: ["I suggest that he is present tomorrow.", "I suggest that he be present tomorrow."],
      quiz: ["It is essential that she ___ on time.", ["is", "be", "was being"], 1, "Essential that ke baad base verb: be."] },
    { id: "mixed-conditionals", title: "Mixed Conditionals (past cause, present result)", level: 8, topic: "Grammar",
      formula: "If + had + participle, would + verb now · If + past, would have + participle",
      en: "Mixed conditionals connect past and present. Past cause, present result: If I had saved money, I would be rich now. Present trait, past result: If she were careful, she would not have lost the keys. This is true expert control of time in English.",
      hi: "Beeti wajah, aaj ka natija — ya aaj ki aadat, beeta natija. Dono samay ek sentence me.",
      when: "Use them to explain life decisions, regrets and character with precision.",
      examples: [["If I had saved money, I would be comfortable now.", "अगर मैंने पैसे बचाए होते, तो आज मैं आराम से होता।"], ["If she were careful, she would not have lost her keys.", "अगर वह सावधान होती, तो उसकी चाबियाँ न खोतीं।"], ["If we had started earlier, we would be home by now.", "अगर हम पहले निकलते, तो अब तक घर पहुँच जाते।"], ["If he spoke English well, he would have got that job.", "अगर वह अच्छी अंग्रेज़ी बोलता, तो उसे वह नौकरी मिल जाती।"], ["If I had practised daily, I would speak fluently today.", "अगर मैंने रोज़ अभ्यास किया होता, तो आज धाराप्रवाह बोलता।"], ["If they were honest, they would have told the truth.", "अगर वे ईमानदार होते, तो सच बता देते।"], ["If you had listened to me, you would not be in trouble now.", "अगर तुमने मेरी बात सुनी होती, तो आज मुसीबत में न होते।"], ["Were it not for your help, I would not be here today.", "अगर आपकी मदद न होती, तो मैं आज यहाँ न होता।"]],
      mistake: ["If I had saved money, I would have be rich now.", "If I had saved money, I would be rich now."],
      quiz: ["If I had studied hard, I ___ confident today.", ["would have be", "would be", "will be"], 1, "Aaj ka natija: would be."] },
    { id: "polite-requests", title: "Polite Requests (Could you...? Would you mind...?)", level: 1, topic: "Speaking",
      formula: "Could you + verb? · Would you mind + verb-ing? · May I + verb?",
      en: "Polite requests sound friendly and professional. Could you please...? is softer than Can you...? Would you mind opening the window? expects No, not at all if it is fine. May I...? asks permission formally.",
      hi: "Could you please sabse safe polite tareeka hai. Would you mind ke baad verb-ing aata hai, aur haan kehne par No, not at all bolte hain.",
      when: "Use these at home, in shops, at work and with strangers — politeness opens doors.",
      examples: [["Could you please help me?", "क्या आप कृपया मेरी मदद कर सकते हैं?"], ["Would you mind opening the window?", "क्या आपको खिड़की खोलने में कोई आपत्ति है?"], ["May I come in, please?", "क्या मैं अंदर आ सकता हूँ?"], ["Could you speak a little slower?", "क्या आप थोड़ा धीरे बोल सकते हैं?"], ["Would you please repeat that?", "क्या आप कृपया वह दोहरा सकते हैं?"], ["May I ask you a question?", "क्या मैं आपसे एक सवाल पूछ सकता हूँ?"], ["Could you tell me the way to the station?", "क्या आप मुझे स्टेशन का रास्ता बता सकते हैं?"], ["Would you mind waiting for five minutes?", "क्या आपको पाँच मिनट इंतज़ार करने में आपत्ति है?"]],
      mistake: ["Would you mind to open the window?", "Would you mind opening the window?"],
      quiz: ["Choose the polite request:", ["Open the window now.", "Could you please open the window?", "You open window."], 1, "Could you please sabse polite hai."] },
    { id: "comparatives-superlatives", title: "Comparatives & Superlatives (bigger, the biggest)", level: 2, topic: "Grammar",
      formula: "big → bigger than → the biggest · good → better → the best · more useful → the most useful",
      en: "Compare two things with -er than or more...than. Compare one against all with the -est or the most. Short adjectives take -er/-est, long ones take more/most. Irregular: good-better-best, bad-worse-worst, far-farther-farthest.",
      hi: "Do cheezon ki tulna: bigger than. Sabse zyada: the biggest. Lambi adjective ke saath more/most lagta hai.",
      when: "Use them for prices, weather, health, work and everyday choices.",
      examples: [["This bag is heavier than that one.", "यह बैग उससे भारी है।"], ["Delhi is bigger than Jaipur.", "दिल्ली जयपुर से बड़ी है।"], ["She is the tallest girl in the class.", "वह कक्षा की सबसे लंबी लड़की है।"], ["Today is hotter than yesterday.", "आज कल से ज़्यादा गर्मी है।"], ["This is the most useful lesson.", "यह सबसे उपयोगी पाठ है।"], ["Your English is better than before.", "आपकी अंग्रेज़ी पहले से बेहतर है।"], ["Health is more important than money.", "सेहत पैसे से ज़्यादा ज़रूरी है।"], ["He is the best player in the team.", "वह टीम का सबसे अच्छा खिलाड़ी है।"]],
      mistake: ["This is more better than that.", "This is better than that."],
      quiz: ["This phone is ___ than my old one.", ["more cheap", "cheaper", "cheapest"], 1, "Short adjective: cheaper than."] },
    { id: "first-conditional", title: "First Conditional (If it rains, we will stay home)", level: 3, topic: "Grammar",
      formula: "If + present simple, will + verb · If + present simple, imperative (advice)",
      en: "The first conditional talks about real future possibilities. If it rains, we will stay home. The if-part uses present simple, never will. For advice: If you feel tired, take rest. Unless means if not: Unless you hurry, you will miss the bus.",
      hi: "Asli sambhavna ke liye: If + present, will + verb. If wale hisse me will kabhi nahi aata.",
      when: "Use it for plans, promises, warnings and advice about the real future.",
      examples: [["If it rains, we will stay at home.", "अगर बारिश हुई, तो हम घर पर रहेंगे।"], ["If you study daily, you will speak well.", "अगर आप रोज़ पढ़ेंगे, तो अच्छी अंग्रेज़ी बोलेंगे।"], ["Unless you hurry, you will miss the train.", "अगर आप जल्दी नहीं करेंगे, तो ट्रेन छूट जाएगी।"], ["If he calls, I will tell him the news.", "अगर उसका फ़ोन आया, तो मैं उसे ख़बर बताऊँगा।"], ["If you feel tired, take some rest.", "अगर थकान महसूस हो, तो थोड़ा आराम कीजिए।"], ["We will go out if the weather is fine.", "अगर मौसम अच्छा रहा, तो हम बाहर जाएँगे।"], ["If she saves money, she will buy a phone.", "अगर वह पैसे बचाएगी, तो फ़ोन खरीदेगी।"], ["If you don't practise, you won't improve.", "अगर अभ्यास नहीं करेंगे, तो सुधार नहीं होगा।"]],
      mistake: ["If it will rain, we will stay home.", "If it rains, we will stay home."],
      quiz: ["If you work hard, you ___ succeed.", ["will", "would have", "had"], 0, "Real future: If + present, will + verb."] },
    { id: "present-perfect-vs-past", title: "Present Perfect vs Past Simple (I have seen / I saw)", level: 4, topic: "Grammar",
      formula: "have/has + participle (no finished time) · past simple + yesterday/last week/in 2020",
      en: "Use present perfect for experience and results connected to now, without a finished time: I have seen this film. Use past simple with a finished time: I saw it yesterday. Ever, never, already, yet and just love the present perfect; yesterday, ago and last year demand past simple.",
      hi: "Samay khatam ho gaya (yesterday, last year) to past simple. Anubhav ya ab se juda natija ho to present perfect.",
      when: "Use this difference in interviews, stories and daily conversation — it is a favourite exam point.",
      examples: [["I have seen this film twice.", "मैं यह फ़िल्म दो बार देख चुका हूँ।"], ["I saw this film yesterday.", "मैंने यह फ़िल्म कल देखी।"], ["Have you ever visited Delhi?", "क्या आप कभी दिल्ली गए हैं?"], ["She has just finished her work.", "उसने अभी-अभी अपना काम ख़त्म किया है।"], ["We visited Jaipur last year.", "हम पिछले साल जयपुर गए थे।"], ["He has never travelled by plane.", "वह कभी हवाई जहाज़ से नहीं गया।"], ["They have already eaten lunch.", "वे पहले ही दोपहर का खाना खा चुके हैं।"], ["I met him two days ago.", "मैं उससे दो दिन पहले मिला था।"]],
      mistake: ["I have seen him yesterday.", "I saw him yesterday."],
      quiz: ["I ___ my keys. I cannot find them now.", ["have lost", "lose yesterday", "loses"], 0, "Ab se juda natija: have lost."] },
    { id: "phone-english", title: "Phone English (speaking clearly on calls)", level: 4, topic: "Professional",
      formula: "This is + name speaking · Could I speak to...? · Please hold on · I'll call you back",
      en: "Phone English has fixed polite phrases. Introduce yourself: Hello, this is Ravi speaking. Ask for someone: Could I speak to Mr Sharma, please? If the line is bad: Sorry, I cannot hear you clearly. Always confirm names, numbers and time before ending.",
      hi: "Phone par pehle apna naam batao, phir kisse baat karni hai. Naam, number aur samay aakhir me dobara confirm karo.",
      when: "Use these phrases for office calls, appointments, delivery and customer calls.",
      examples: [["Hello, this is Ravi speaking.", "नमस्ते, मैं रवि बोल रहा हूँ।"], ["Could I speak to Mr Sharma, please?", "क्या मैं श्री शर्मा से बात कर सकता हूँ?"], ["Please hold on for a moment.", "कृपया एक पल रुकिए।"], ["Sorry, I cannot hear you clearly.", "माफ़ कीजिए, आपकी आवाज़ साफ़ नहीं आ रही।"], ["He is busy right now. Can I take a message?", "वह अभी व्यस्त हैं। क्या मैं संदेश ले सकता हूँ?"], ["I will call you back in ten minutes.", "मैं दस मिनट में आपको वापस फ़ोन करूँगा।"], ["Could you spell your name, please?", "क्या आप अपना नाम अक्षर-अक्षर बता सकते हैं?"], ["Thank you for calling. Goodbye.", "फ़ोन करने के लिए धन्यवाद। अलविदा।"]],
      mistake: ["I am Ravi speaking this side.", "This is Ravi speaking."],
      quiz: ["Choose the correct phone introduction:", ["Myself Ravi this side.", "Hello, this is Ravi speaking.", "I Ravi, who you?"], 1, "Phone par: This is + name + speaking."] },
    { id: "customer-service-english", title: "Customer Service English (calm, clear, helpful)", level: 6, topic: "Professional",
      formula: "I understand your concern · Let me check that for you · I apologise for the inconvenience",
      en: "Good service English is calm and solution-first. Acknowledge feelings before facts: I understand your concern. Offer action: Let me check that for you right away. Apologise for the inconvenience, give a clear time, and close by checking: Is there anything else I can help you with?",
      hi: "Pehle grahak ki baat samjho, phir hal batao. Gussa shant karne wale shabd: I understand, I apologise, let me check.",
      when: "Use it in shops, support calls, hotels, clinics and any job with customers.",
      examples: [["I understand your concern, sir.", "मैं आपकी चिंता समझता हूँ, सर।"], ["Let me check that for you right away.", "मैं अभी आपके लिए यह जाँच करता हूँ।"], ["I apologise for the inconvenience.", "असुविधा के लिए मैं माफ़ी चाहता हूँ।"], ["Your order will arrive by tomorrow evening.", "आपका ऑर्डर कल शाम तक पहुँच जाएगा।"], ["Could you please share your order number?", "क्या आप कृपया अपना ऑर्डर नंबर बता सकते हैं?"], ["We will replace the damaged item free of cost.", "हम क्षतिग्रस्त वस्तु बिना शुल्क बदल देंगे।"], ["Thank you for your patience.", "आपके धैर्य के लिए धन्यवाद।"], ["Is there anything else I can help you with?", "क्या मैं आपकी किसी और चीज़ में मदद कर सकता हूँ?"]],
      mistake: ["You are wrong, calm down first.", "I understand your concern. Let me check that for you."],
      quiz: ["A customer is angry. Best first line:", ["Calm down, it is not my fault.", "I understand your concern. Let me check that for you.", "Call again later."], 1, "Pehle samjho, phir hal — yahi professional tareeka hai."] },
    { id: "future-will-going-to", title: "Future: will vs going to (plans, promises, decisions)", level: 2, topic: "Grammar",
      formula: "will + verb (decision now / promise / prediction) · am/is/are + going to + verb (plan already made)",
      en: "Use going to for plans you decided before speaking: We are going to visit our village. Use will for a decision made at this moment, a promise, or an offer: I will help you. For predictions, going to fits when you can see signs now: Look at the clouds — it is going to rain.",
      hi: "Pehle se bana plan = going to. Abhi-abhi liya faisla, vaada ya madad ki peshkash = will. Aasman dekh kar barish ka andaza bhi going to.",
      when: "Use these every day for plans, promises, offers of help and weather talk.",
      examples: [["We are going to visit our village next week.", "हम अगले हफ़्ते अपने गाँव जाने वाले हैं।"], ["I will help you with this bag.", "मैं इस बैग में आपकी मदद करूँगा।"], ["Look at the clouds. It is going to rain.", "बादल देखो। बारिश होने वाली है।"], ["She is going to start a new job in January.", "वह जनवरी में नई नौकरी शुरू करने वाली है।"], ["I promise I will call you tonight.", "मैं वादा करता हूँ, आज रात आपको फ़ोन करूँगा।"], ["Are you going to study this evening?", "क्या तुम आज शाम पढ़ने वाले हो?"], ["Do not worry, everything will be fine.", "चिंता मत करो, सब ठीक होगा।"], ["They are going to buy a house this year.", "वे इस साल घर खरीदने वाले हैं।"]],
      mistake: ["I going to market tomorrow.", "I am going to the market tomorrow."],
      quiz: ["Your friend is carrying a heavy bag. You decide now to help:", ["I am going to help you yesterday.", "I will help you.", "I help you tomorrow plan."], 1, "Abhi liya faisla ya peshkash — will use karo."] },
    { id: "past-perfect", title: "Past Perfect (had done — pehle wala kaam)", level: 5, topic: "Grammar",
      formula: "had + past participle (V3) · The train had left before we reached the station",
      en: "When two things happened in the past, the earlier one takes had + V3 and the later one takes past simple. The film had started before we arrived: starting happened first. Words like before, after, already and by the time often signal it.",
      hi: "Past me do kaam hue — jo pehle hua usme had + V3, jo baad me hua usme simple past. Train ja chuki thi, phir hum pahunche.",
      when: "Use it in stories, interviews and explanations: what had already happened before something else.",
      examples: [["The train had left before we reached the station.", "हमारे स्टेशन पहुँचने से पहले ट्रेन जा चुकी थी।"], ["She had finished her work before lunch.", "उसने दोपहर के खाने से पहले अपना काम खत्म कर लिया था।"], ["I had never seen snow before I came to Canada.", "कनाडा आने से पहले मैंने कभी बर्फ़ नहीं देखी थी।"], ["After he had eaten, he went to sleep.", "खाना खा लेने के बाद वह सोने चला गया।"], ["The shop had closed by the time we arrived.", "हमारे पहुँचने तक दुकान बंद हो चुकी थी।"], ["They had already left when I called.", "जब मैंने फ़ोन किया, वे पहले ही जा चुके थे।"], ["Had you met her before that day?", "क्या तुम उस दिन से पहले उससे मिले थे?"], ["He was tired because he had worked all night.", "वह थका था क्योंकि उसने सारी रात काम किया था।"]],
      mistake: ["The train left before we had reached the station.", "The train had left before we reached the station."],
      quiz: ["Choose the correct sentence:", ["The film started before we had arrived.", "The film had started before we arrived.", "The film has start before we arrived."], 1, "Jo pehle hua (film start) usme had + V3."] },
    { id: "articles-a-an-the", title: "Articles: a / an / the (ek, woh wala)", level: 1, topic: "Grammar",
      formula: "a + consonant sound · an + vowel sound · the = specific/known · no article = general",
      en: "Use a or an for one thing mentioned for the first time: I saw a dog. Use an before a vowel sound, not just a vowel letter: an hour, an honest man, but a university. Use the when both people know which one: the dog is barking. Use no article for general plurals and uncountable nouns: Dogs are loyal. I like music. Professions take a/an: She is a teacher.",
      hi: "Pehli baar ek cheez = a/an. Dono ko pata hai kaun si = the. Aam baat me koi article nahi: I like music. Profession se pehle hamesha a/an.",
      when: "Use articles in almost every sentence — shopping, introductions, work and stories.",
      examples: [["I saw a dog near the park.", "मैंने पार्क के पास एक कुत्ता देखा।"], ["The dog was very friendly.", "वह कुत्ता बहुत दोस्ताना था।"], ["She is an honest person.", "वह एक ईमानदार व्यक्ति है।"], ["He is a teacher at our school.", "वह हमारे स्कूल में अध्यापक है।"], ["Please close the door.", "कृपया दरवाज़ा बंद कर दीजिए।"], ["I need an umbrella today.", "मुझे आज एक छतरी चाहिए।"], ["Music makes me happy.", "संगीत मुझे खुश करता है।"], ["This is the best day of my life.", "यह मेरे जीवन का सबसे अच्छा दिन है।"]],
      mistake: ["He is teacher.", "He is a teacher."],
      quiz: ["She is ___ honest girl.", ["a", "an", "the"], 1, "Honest me h silent hai, vowel sound se shuru hota hai, isliye an."] },
    { id: "doctor-health-english", title: "Doctor & Health English (symptoms, appointment, medicine)", level: 3, topic: "Speaking",
      formula: "I have had + symptom + for/since · It hurts when I... · I am allergic to... · Could I book an appointment?",
      en: "At a clinic, say three things clearly: the symptom, how long, and how bad. I have had back pain for two weeks. It hurts when I lift heavy things. Add allergies and current medicine: I am allergic to penicillin. Then ask the next step: When should I come back for a follow-up?",
      hi: "Doctor ko teen baatein saaf batao: takleef kya hai, kab se hai, kitni zyada hai. Allergy aur chal rahi dawai bhi zaroor batao.",
      when: "Use it at clinics, pharmacies and hospitals, and when calling in sick at work.",
      examples: [["Could I book an appointment for tomorrow?", "क्या मैं कल के लिए अपॉइंटमेंट ले सकता हूँ?"], ["I have had a fever for two days.", "मुझे दो दिन से बुखार है।"], ["My back hurts when I lift heavy things.", "भारी चीज़ उठाने पर मेरी पीठ में दर्द होता है।"], ["I am allergic to penicillin.", "मुझे पेनिसिलिन से एलर्जी है।"], ["How many times a day should I take this medicine?", "मुझे यह दवाई दिन में कितनी बार लेनी चाहिए?"], ["Should I take it before or after food?", "क्या मुझे इसे खाने से पहले लूँ या बाद में?"], ["I need a sick note for my employer.", "मुझे अपने नियोक्ता के लिए बीमारी का नोट चाहिए।"], ["When should I come back for a follow-up?", "मुझे दोबारा जाँच के लिए कब आना चाहिए?"]],
      mistake: ["I am having fever since two days.", "I have had a fever for two days."],
      quiz: ["You want to see a doctor tomorrow. Best line:", ["Give me doctor tomorrow.", "Could I book an appointment for tomorrow?", "I am appointment tomorrow."], 1, "Appointment ke liye polite line: Could I book an appointment...?"] },
    { id: "indirect-questions", title: "Indirect Questions (Could you tell me where...?)", level: 4, topic: "Grammar",
      formula: "Could you tell me + wh-word + subject + verb? · Do you know if/whether + subject + verb?",
      en: "An indirect question sounds softer and more polite than a direct question, so it is perfect with strangers, officers and customers. The trap is word order: after Could you tell me, use normal statement order, not question order. Say Could you tell me where the station is, not where is the station. If there is no wh-word, use if or whether: Do you know if the office is open?",
      hi: "Indirect question zyada polite lagta hai. Dhyaan do: Could you tell me ke baad normal sentence wala order aata hai — where the station is, where is the station nahi.",
      when: "Use it when asking for directions, prices, timings and information from strangers, staff or officers.",
      examples: [["Could you tell me where the bus stop is?", "क्या आप बता सकते हैं कि बस स्टॉप कहाँ है?"], ["Do you know what time the office opens?", "क्या आपको पता है कि दफ़्तर कितने बजे खुलता है?"], ["Could you tell me how much this costs?", "क्या आप बता सकते हैं कि इसकी कीमत कितनी है?"], ["Do you know if the store is open on Sunday?", "क्या आपको पता है कि दुकान रविवार को खुली है या नहीं?"], ["I wonder why he is late today.", "मुझे हैरानी है कि वह आज देर से क्यों आया है।"], ["Could you explain how this machine works?", "क्या आप समझा सकते हैं कि यह मशीन कैसे काम करती है?"], ["Do you know where I can park my car?", "क्या आपको पता है कि मैं अपनी कार कहाँ पार्क कर सकता हूँ?"], ["I am not sure whether she will come tomorrow.", "मुझे पक्का नहीं है कि वह कल आएगी या नहीं।"]],
      mistake: ["Could you tell me where is the station?", "Could you tell me where the station is?"],
      quiz: ["Choose the correct polite question:", ["Could you tell me where is the bank?", "Could you tell me where the bank is?", "Could you tell me where bank is the?"], 1, "Indirect question me statement wala order: where + the bank + is."] },
    { id: "rent-housing-english", title: "Rent & Housing English (room, lease, deposit, repairs)", level: 3, topic: "Speaking",
      formula: "Is it still available? · Are utilities included? · How much is the deposit? · Could you please fix...?",
      en: "Before you take a room, ask five things: the monthly rent, whether utilities like electricity and water are included, the deposit, parking or laundry charges, and how much notice you must give before moving out. For repairs, be specific and polite: The sink is leaking. Could you please send someone to fix it? A short written message creates a clear record.",
      hi: "Kamra lene se pehle rent, bijli-paani (utilities), deposit, parking aur notice period saaf poochho. Marammat ke liye polite aur specific message bhejo.",
      when: "Use it when searching for a room or home, talking to a landlord, and asking for repairs.",
      examples: [["Is this room still available?", "क्या यह कमरा अभी भी उपलब्ध है?"], ["How much is the rent per month?", "किराया प्रति महीना कितना है?"], ["Are utilities included in the rent?", "क्या बिजली-पानी का खर्च किराए में शामिल है?"], ["When can I move in?", "मैं कब आकर रह सकता हूँ?"], ["How much is the security deposit?", "सुरक्षा जमा राशि कितनी है?"], ["Is parking included, or is it extra?", "क्या पार्किंग शामिल है, या उसके अलग पैसे हैं?"], ["The sink is leaking. Could you please send someone to fix it?", "सिंक से पानी टपक रहा है। क्या आप कृपया किसी को ठीक करने भेज सकते हैं?"], ["How much notice do I need to give before moving out?", "घर छोड़ने से पहले मुझे कितने समय पहले बताना होगा?"]],
      mistake: ["I want a house on rent.", "I am looking for a house to rent."],
      quiz: ["'Utilities are included in the rent' ka matlab hai:", ["Bijli-paani ka kharch rent me shamil hai.", "Rent bilkul free hai.", "Parking free hai."], 0, "Utilities matlab bijli, paani, heating jaise kharch; included matlab rent me shamil."] },
    { id: "airport-travel-english", title: "Airport & Travel English (check-in, boarding, baggage)", level: 3, topic: "Speaking",
      formula: "I would like a window seat. · Where is gate...? · My bag has not arrived. · How long is the layover?",
      en: "At the airport, keep four words ready: check-in (getting your boarding pass), boarding (getting on the plane), gate (the door where your flight leaves), and baggage claim (where you collect your suitcase). A layover is the waiting time between two flights. If something goes wrong, say the problem in one clear sentence, then ask for help: My bag has not arrived. Could you please help me trace it?",
      hi: "Airport par check-in, boarding, gate aur baggage claim — ye chaar shabd sabse zyada kaam aate hain. Problem ho to pehle ek saaf line me problem bolo, phir madad maango.",
      when: "Use it at check-in counters, security, immigration, boarding gates and baggage claim.",
      examples: [["I would like a window seat, please.", "कृपया मुझे खिड़की वाली सीट दीजिए।"], ["How many bags can I check in?", "मैं कितने बैग चेक-इन कर सकता हूँ?"], ["Where is the boarding gate for this flight?", "इस फ़्लाइट का बोर्डिंग गेट कहाँ है?"], ["My flight is delayed by two hours.", "मेरी फ़्लाइट दो घंटे देर से है।"], ["How long is the layover in Delhi?", "दिल्ली में ठहराव कितनी देर का है?"], ["I am travelling for tourism.", "मैं घूमने के लिए यात्रा कर रहा हूँ।"], ["My suitcase has not arrived at baggage claim.", "मेरा सूटकेस बैगेज क्लेम पर नहीं आया है।"], ["Could you please help me find my gate?", "क्या आप कृपया मेरा गेट ढूँढने में मदद कर सकते हैं?"]],
      mistake: ["I want to do check-in of my bag.", "I would like to check in my bag."],
      quiz: ["'My flight has a three-hour layover' ka matlab hai:", ["Flight teen ghante late hai.", "Do flights ke beech teen ghante ka intezaar hai.", "Flight teen ghante ki hai."], 1, "Layover matlab connecting flights ke beech ka waiting time."] },
    { id: "so-such-too-enough", title: "so / such / too / enough (itna... ki)", level: 4, topic: "Grammar",
      formula: "so + adjective + that... · such a/an + adjective + noun + that... · too + adjective + to + verb · adjective + enough + to + verb",
      en: "Use so before an adjective alone: The tea was so hot that I could not drink it. Use such before a noun phrase: It was such a hot day that we stayed inside. Too means more than needed, and the result is negative: This bag is too heavy to carry. Enough means the right amount, and it comes after the adjective: He is strong enough to lift it. With nouns, enough comes before: We have enough time.",
      hi: "so + adjective, such + noun wala hissa. too matlab hadd se zyada (result negative), enough matlab kaafi — adjective ke baad, noun se pehle aata hai.",
      when: "Use it to explain results: why you could not do something, or why something was possible.",
      examples: [["The movie was so boring that I fell asleep.", "फ़िल्म इतनी उबाऊ थी कि मुझे नींद आ गई।"], ["It was such a beautiful day that we went to the park.", "दिन इतना सुंदर था कि हम पार्क गए।"], ["This coffee is too hot to drink.", "यह कॉफ़ी पीने के लिए बहुत ज़्यादा गर्म है।"], ["She is old enough to drive a car.", "वह कार चलाने के लिए पर्याप्त बड़ी है।"], ["We do not have enough money for a taxi.", "हमारे पास टैक्सी के लिए पर्याप्त पैसे नहीं हैं।"], ["He spoke so fast that I could not understand him.", "वह इतनी तेज़ बोला कि मैं उसे समझ नहीं पाया।"], ["It is too late to call him now.", "अब उसे फ़ोन करने के लिए बहुत देर हो गई है।"], ["Is this box light enough to carry upstairs?", "क्या यह डिब्बा ऊपर ले जाने के लिए पर्याप्त हल्का है?"]],
      mistake: ["He is enough strong to lift it.", "He is strong enough to lift it."],
      quiz: ["Choose the correct sentence:", ["It was so a nice day.", "It was such a nice day.", "It was such nice a day."], 1, "such ke baad a/an + adjective + noun: such a nice day. so ke baad sirf adjective aata hai."] },
    { id: "numbers-prices-time", title: "Numbers, Prices & Time (kitna? kab?)", level: 1, topic: "Speaking",
      formula: "How much is it? · It is five dollars. · What time is it? · at 7 o'clock · half past seven · quarter to eight",
      en: "Say prices as number + dollars/cents: $5.50 is five dollars fifty. For time, use o'clock only for exact hours, half past for :30, and quarter past/to for :15 and :45. Always say at before a clock time: at seven, at half past seven. Dates use on: on Monday, on 20 December.",
      hi: "Daam number + dollars me bolo. Samay ke liye at lagao: at seven. :30 half past, :15 quarter past, :45 quarter to hota hai.",
      when: "Use it in shops, buses, appointments and daily routine talk.",
      examples: [["How much is this shirt?", "यह शर्ट कितने की है?"], ["It is twenty dollars.", "यह बीस डॉलर की है।"], ["The total is fifteen dollars fifty.", "कुल पंद्रह डॉलर पचास सेंट हैं।"], ["What time is it now?", "अभी कितने बजे हैं?"], ["My class starts at nine o'clock.", "मेरी क्लास नौ बजे शुरू होती है।"], ["The bus leaves at half past six.", "बस साढ़े छह बजे निकलती है।"], ["Please come at quarter to eight.", "कृपया पौने आठ बजे आ जाना।"], ["My appointment is on Monday.", "मेरी अपॉइंटमेंट सोमवार को है।"]],
      mistake: ["I will come on 7 o'clock.", "I will come at 7 o'clock."],
      quiz: ["'Half past seven' ka matlab hai:", ["7:15", "7:30", "7:45"], 1, "Half past matlab aadha ghanta aage: half past seven = 7:30."] },
    { id: "shopping-bargaining-english", title: "Shopping & Bargaining English (daam kam karo)", level: 2, topic: "Speaking",
      formula: "Do you have this in a bigger size? · Can I try it on? · Is there a discount? · That is too expensive for me.",
      en: "In a shop, ask about size, colour and price before you decide. Try on means wear it to check the fit. If the price is high, stay polite: That is a bit expensive for me. Is there any discount? Bargaining is normal in markets, but in big stores the price is usually fixed, so ask about a sale instead.",
      hi: "Dukaan me size, rang aur daam pehle poochho. Try on matlab pehen kar dekhna. Daam zyada ho to polite bolo: Is there any discount?",
      when: "Use it in clothes shops, markets, shoe stores and grocery shops.",
      examples: [["Do you have this in a larger size?", "क्या यह बड़े साइज़ में है?"], ["Can I try it on, please?", "क्या मैं इसे पहन कर देख सकता हूँ?"], ["This colour does not suit me.", "यह रंग मुझ पर नहीं जँचता।"], ["That is a bit expensive for me.", "यह मेरे लिए थोड़ा महँगा है।"], ["Is there any discount on this?", "क्या इस पर कोई छूट है?"], ["Can you give me a better price?", "क्या आप मुझे बेहतर दाम दे सकते हैं?"], ["I will take two of these.", "मैं इनमें से दो लूँगा।"], ["Can I pay by card?", "क्या मैं कार्ड से भुगतान कर सकता हूँ?"]],
      mistake: ["What is the cost of this pant?", "How much are these pants?"],
      quiz: ["'Can I try it on?' ka matlab hai:", ["Kya main ise khareed sakta hun?", "Kya main ise pehen kar dekh sakta hun?", "Kya main ise wapas kar sakta hun?"], 1, "Try on matlab kapde/jute pehen kar fit check karna."] },
    { id: "bank-money-english", title: "Bank & Money English (account, deposit, fees)", level: 3, topic: "Professional",
      formula: "I would like to open an account. · I want to deposit / withdraw money. · What are the monthly fees?",
      en: "At a bank, deposit means put money in, withdraw means take money out, and a statement shows all your transactions. Ask about monthly fees, minimum balance and interest before you open an account. For sending money, say: I would like to transfer money to this account. Always confirm the amount and the name before you press confirm.",
      hi: "Deposit matlab paisa jama karna, withdraw matlab nikalna, statement matlab saare len-den ki list. Account kholne se pehle fees zaroor poochho.",
      when: "Use it at banks, money-transfer counters and when paying fees or rent.",
      examples: [["I would like to open a savings account.", "मैं एक बचत खाता खोलना चाहता हूँ।"], ["I want to deposit five hundred dollars.", "मैं पाँच सौ डॉलर जमा करना चाहता हूँ।"], ["How much can I withdraw in one day?", "मैं एक दिन में कितने पैसे निकाल सकता हूँ?"], ["What are the monthly fees for this account?", "इस खाते की मासिक फीस कितनी है?"], ["Is there a minimum balance?", "क्या कोई न्यूनतम बैलेंस रखना पड़ता है?"], ["I would like to transfer money to India.", "मैं भारत पैसे भेजना चाहता हूँ।"], ["Could I get a statement for last month?", "क्या मुझे पिछले महीने का स्टेटमेंट मिल सकता है?"], ["My card is not working. Could you please check it?", "मेरा कार्ड काम नहीं कर रहा है। क्या आप कृपया इसे देख सकते हैं?"]],
      mistake: ["I want to take out money from my account yesterday.", "I withdrew money from my account yesterday."],
      quiz: ["'Withdraw' ka matlab hai:", ["Paisa jama karna", "Paisa nikalna", "Paisa bhejna"], 1, "Withdraw matlab account se paisa nikalna; deposit uska ulta hai."] },
    { id: "opinions-agree-disagree", title: "Opinions: Agree, Disagree & Give Reasons", level: 4, topic: "Speaking",
      formula: "In my opinion... · I agree because... · I see your point, but... · On the other hand...",
      en: "A strong opinion has three parts: your view, a reason, and an example. I think online classes are useful because they save time. For example, I study after work. To disagree politely, first accept part of the other view: I see your point, but I think practice with people is also important. This sounds mature in interviews and meetings.",
      hi: "Achhi raay ke teen hisse: apni baat, wajah, aur example. Asahmati polite rakho: I see your point, but...",
      when: "Use it in interviews, meetings, group discussions and daily conversation.",
      examples: [["In my opinion, practice is more important than grammar rules.", "मेरी राय में, अभ्यास व्याकरण के नियमों से ज़्यादा ज़रूरी है।"], ["I agree with you because speaking daily builds confidence.", "मैं आपसे सहमत हूँ क्योंकि रोज़ बोलने से आत्मविश्वास बढ़ता है।"], ["I see your point, but I think it depends on the person.", "मैं आपकी बात समझता हूँ, लेकिन मुझे लगता है यह व्यक्ति पर निर्भर करता है।"], ["On the other hand, online classes save a lot of time.", "दूसरी ओर, ऑनलाइन क्लास से बहुत समय बचता है।"], ["For example, I practise English on my way to work.", "उदाहरण के लिए, मैं काम पर जाते समय अंग्रेज़ी का अभ्यास करता हूँ।"], ["To be honest, I am not sure about that.", "सच कहूँ तो, मुझे इस बारे में पक्का नहीं पता।"], ["That is true, but there is another side to it.", "यह सच है, लेकिन इसका दूसरा पहलू भी है।"], ["In short, small daily practice works best.", "संक्षेप में, रोज़ का छोटा अभ्यास सबसे अच्छा काम करता है।"]],
      mistake: ["I am agree with you.", "I agree with you."],
      quiz: ["Polite disagreement ke liye best line kaun si hai?", ["You are wrong.", "I see your point, but I think differently.", "No, never."], 1, "Pehle dusre ki baat samjho, phir but ke baad apni baat rakho — ye polite aur professional hai."] },
    { id: "workplace-safety-english", title: "Workplace Safety English (instructions, hazards, reporting)", level: 5, topic: "Professional",
      formula: "Watch out! · Wear your gloves. · The floor is wet. · I need to report an injury. · Where is the first-aid kit?",
      en: "Safety English must be short and clear. A hazard is anything that can hurt you: a wet floor, a heavy box, a moving forklift. Report means tell your supervisor officially. If you are hurt, say what happened, where it hurts, and when it happened: I slipped near the dock at 10 a.m. My back hurts. Clear words protect your health and your job.",
      hi: "Hazard matlab khatra. Chot lage to supervisor ko saaf batao: kya hua, kahan dard hai, kab hua. Ye tumhari sehat aur naukri dono ki hifazat hai.",
      when: "Use it in warehouses, factories, construction sites and any physical job.",
      examples: [["Watch out, the floor is wet.", "ध्यान दो, फ़र्श गीला है।"], ["Please wear your gloves and safety shoes.", "कृपया अपने दस्ताने और सुरक्षा जूते पहनो।"], ["This box is too heavy to lift alone.", "यह डिब्बा अकेले उठाने के लिए बहुत भारी है।"], ["Could you please help me lift this?", "क्या आप कृपया इसे उठाने में मेरी मदद कर सकते हैं?"], ["I need to report an injury.", "मुझे एक चोट की रिपोर्ट करनी है।"], ["I slipped near the loading dock this morning.", "मैं आज सुबह लोडिंग डॉक के पास फिसल गया।"], ["Where is the first-aid kit?", "प्राथमिक उपचार किट कहाँ है?"], ["Please keep this walkway clear.", "कृपया इस रास्ते को खाली रखो।"]],
      mistake: ["My back is paining since morning.", "My back has been hurting since morning."],
      quiz: ["'Hazard' ka matlab hai:", ["Chhutti", "Khatra / nuksan pahuncha sakne wali cheez", "Supervisor"], 1, "Hazard matlab koi bhi cheez jo chot ya nuksan pahuncha sakti hai."] },
    { id: "ellipsis-substitution", title: "Short Answers: so do I / neither do I / I hope so", level: 6, topic: "Grammar",
      formula: "I like tea. — So do I. · I don't smoke. — Neither do I. · Will it rain? — I hope not.",
      en: "Native speakers avoid repeating whole sentences. Agree with a positive sentence with so + auxiliary + subject: I am tired. So am I. Agree with a negative sentence with neither/nor: I cannot swim. Neither can I. Disagree by changing the auxiliary: I like coffee. I don't. Match the auxiliary of the first sentence: do, am, can, will, have.",
      hi: "Poora sentence dobara mat bolo. Positive se sahmati: So do I. Negative se sahmati: Neither do I. Auxiliary pehle sentence wala hi rakho.",
      when: "Use it in natural conversation to sound fluent and quick.",
      examples: [["I love spicy food. — So do I.", "मुझे तीखा खाना पसंद है। — मुझे भी।"], ["I am very tired today. — So am I.", "मैं आज बहुत थका हूँ। — मैं भी।"], ["I don't drink coffee. — Neither do I.", "मैं कॉफ़ी नहीं पीता। — मैं भी नहीं।"], ["I can't speak French. — Neither can I.", "मैं फ़्रेंच नहीं बोल सकता। — मैं भी नहीं।"], ["She has finished her work. — So have I.", "उसने अपना काम खत्म कर लिया है। — मैंने भी।"], ["Will he come tomorrow? — I hope so.", "क्या वह कल आएगा? — मुझे उम्मीद है।"], ["Is it going to rain? — I hope not.", "क्या बारिश होने वाली है? — उम्मीद है नहीं।"], ["I enjoyed the movie. — I didn't, actually.", "मुझे फ़िल्म पसंद आई। — मुझे नहीं, सच में।"]],
      mistake: ["I don't like tea. — So don't I.", "I don't like tea. — Neither do I."],
      quiz: ["'I am busy today.' Sahmati ke liye sahi jawab:", ["So do I.", "So am I.", "Neither am I."], 1, "Pehle sentence me am hai, isliye So am I. Auxiliary match karna hai."] },
    { id: "participle-clauses", title: "Participle Clauses (Walking home, I saw...)", level: 7, topic: "Grammar",
      formula: "Walking home, I saw an old friend. · Having finished work, she went home. · Seen from above, the city looks small.",
      en: "A participle clause shortens a sentence when both parts have the same subject. Walking home, I saw a friend means While I was walking home, I saw a friend. Having + past participle shows the first action finished earlier: Having finished the report, he left. Use a past participle for passive meaning: Built in 1990, the bridge is still strong. The subject after the comma must be the doer, or the sentence becomes wrong.",
      hi: "Dono hisso ka subject ek ho to sentence chhota kar sakte ho: Walking home, I saw... Comma ke baad wala subject hi kaam karne wala hona chahiye.",
      when: "Use it in writing, reports and advanced speaking to sound smooth and professional.",
      examples: [["Walking to work, I listen to English podcasts.", "काम पर जाते हुए, मैं अंग्रेज़ी पॉडकास्ट सुनता हूँ।"], ["Having finished his shift, he went straight home.", "अपनी शिफ्ट खत्म करके, वह सीधे घर गया।"], ["Seen from the hill, the town looks very small.", "पहाड़ी से देखने पर, शहर बहुत छोटा लगता है।"], ["Not knowing the answer, she stayed silent.", "जवाब न जानते हुए, वह चुप रही।"], ["Built in 1990, this bridge is still very strong.", "1990 में बना यह पुल अब भी बहुत मज़बूत है।"], ["Smiling politely, the manager welcomed the new team.", "मुस्कुराते हुए, मैनेजर ने नई टीम का स्वागत किया।"], ["Having saved enough money, they bought a small house.", "पर्याप्त पैसे बचाकर, उन्होंने एक छोटा घर खरीदा।"], ["Written in simple English, this book is easy to read.", "सरल अंग्रेज़ी में लिखी यह किताब पढ़ने में आसान है।"]],
      mistake: ["Walking home, the rain started.", "Walking home, I got caught in the rain."],
      quiz: ["Sahi sentence kaun sa hai?", ["Having finished the work, the office was empty.", "Having finished the work, she left the office.", "Having finished, the work she left."], 1, "Comma ke baad subject wahi hona chahiye jisne kaam khatm kiya: she."] },
    { id: "hedging-formal-english", title: "Hedging & Formal English (tends to, arguably, likely)", level: 8, topic: "Professional",
      formula: "It tends to... · It is likely that... · Arguably, ... · The results suggest that... · to a large extent",
      en: "Advanced English rarely says things are 100 percent certain. Hedging words make claims careful and professional: tends to (usually), likely (probably), arguably (many would say), suggest (show indirectly). In reports and interviews this sounds intelligent, not weak: The data suggests that prices are likely to rise. Use it when evidence is strong but not absolute.",
      hi: "Advanced English me har baat 100% pakki nahi boli jati. tends to, likely, arguably jaise shabd baat ko professional aur savdhaan banate hain.",
      when: "Use it in reports, presentations, academic writing and senior-level interviews.",
      examples: [["Prices tend to rise in the summer.", "गर्मियों में कीमतें बढ़ने की प्रवृत्ति होती है।"], ["It is likely that the project will finish early.", "संभावना है कि प्रोजेक्ट जल्दी खत्म हो जाएगा।"], ["Arguably, practice matters more than talent.", "कहा जा सकता है कि अभ्यास प्रतिभा से ज़्यादा मायने रखता है।"], ["The results suggest that the new method works.", "परिणाम बताते हैं कि नया तरीका काम करता है।"], ["To a large extent, confidence comes from preparation.", "बड़ी हद तक, आत्मविश्वास तैयारी से आता है।"], ["This approach may not suit every learner.", "यह तरीका हर सीखने वाले के लिए उपयुक्त नहीं हो सकता।"], ["Generally speaking, shorter lessons are easier to remember.", "आम तौर पर, छोटे पाठ याद रखना आसान होता है।"], ["The evidence points to a clear improvement.", "सबूत स्पष्ट सुधार की ओर इशारा करते हैं।"]],
      mistake: ["It is 100 percent sure that prices will rise.", "Prices are likely to rise."],
      quiz: ["'The data suggests...' ka matlab hai:", ["Data pakka saboot hai", "Data ishara karta hai, pakka daava nahi", "Data galat hai"], 1, "Suggest matlab ishara karna — hedging me daava savdhaani se kiya jata hai."] }

  ];
  window.NI_CONTENT = { version: 10, lessons: LESSONS };

  /* ---------- Renderer: search, filter, bookmark, continue ---------- */
  function btn(label, cls, fn) {
    const b = document.createElement("button"); b.type = "button"; b.className = "ni-btn " + (cls || ""); b.textContent = label;
    b.addEventListener("click", fn); return b;
  }
  function buildMoreLessons() {
    const learn = $("#learn"); if (!learn || $("#moreLessons")) return;
    const done = new Set(store.get("100ni-big-lessons-4-v1", []));
    const bookmarks = new Set(store.get("100ni-bookmarks-v1", []));
    const el = document.createElement("section"); el.className = "ni-card"; el.id = "moreLessons";
    el.innerHTML = `<p class="ni-eyebrow">MORE BIG LESSONS · LEVELS 1 TO 8</p>
      <h2>More Lessons — search and bookmark</h2>
      <p>${LESSONS.length} more big lessons: grammar, speaking and professional English. Lessons are in English; Hindi is used only for meanings and short hard-point notes. Each lesson has the pattern, 8 examples with voice, a common mistake, speaking + listening practice and a mini-quiz. Lessons unlock one by one — 🔒 lessons open when you reach them.</p>`;
    const controls = document.createElement("div"); controls.className = "ni-lesson-controls";
    controls.innerHTML = `
      <input id="lessonSearch4" type="search" placeholder="Search lessons… (for example: passive, interview)" aria-label="Search lessons">
      <select id="lessonLevel4" aria-label="Filter by level">
        <option value="0">All levels</option>
        ${[1,2,3,4,5,6,7,8].map((n) => `<option value="${n}">Level ${n}${n === 1 ? " (easy)" : n === 8 ? " (very hard)" : ""}</option>`).join("")}
      </select>
      <select id="lessonTopic4" aria-label="Filter by topic">
        <option value="">All topics</option><option>Grammar</option><option>Speaking</option><option>Professional</option>
      </select>
      <label class="ni-check"><input id="lessonBookmarked4" type="checkbox"> 🔖 Bookmarked only</label>`;
    const continueRow = document.createElement("div"); continueRow.className = "ni-actions";
    const count = document.createElement("p"); count.className = "ni-meta"; count.setAttribute("role", "status");
    const list = document.createElement("div"); list.className = "ni-grammar-list";
    const view = document.createElement("div"); view.id = "moreLessonView";
    el.append(controls, continueRow, count, list, view);

    const saveBookmarks = () => store.set("100ni-bookmarks-v1", [...bookmarks]);
    const openLesson = (lesson) => {
      if (window.NI_STAGE && !window.NI_STAGE.canOpenLesson("big4", lesson.id)) return;
      store.set("100ni-last-lesson-v1", { id: lesson.id, at: Date.now() });
      $$("button[data-lesson]", list).forEach((b) => b.classList.toggle("active", b.dataset.lesson === lesson.id));
      view.innerHTML = `
        <p class="ni-meta" style="margin-top:18px">Level ${lesson.level} / 8 · ${esc(lesson.topic)}</p>
        <h3 style="font-size:24px;margin:6px 0">${esc(lesson.title)}</h3>
        <p><b>Pattern / Formula:</b> ${esc(lesson.formula)}</p>
        <p>${esc(lesson.en)}</p>
        <p class="ni-hindi"><b>Hindi note:</b> ${esc(lesson.hi)}</p>
        <p class="ni-meta">When to use it</p><p>${esc(lesson.when)} Say each example aloud three times: slow, normal, then without looking. Change one word and make your own sentence.</p>
        <p class="ni-meta">Examples — listen and repeat</p>
        ${lesson.examples.map(([en, hi]) => `<p class="ni-sentence" style="font-size:18px">${esc(en)}</p><p class="ni-hindi">${esc(hi)}</p>`).join("")}
        <p class="ni-meta">Common mistake Hindi speakers make</p>
        <p>❌ ${esc(lesson.mistake[0])}<br>✅ <b>${esc(lesson.mistake[1])}</b></p>
        <p class="ni-meta">Speaking practice</p>
        <p>Say every example aloud without looking. Then make 3 new sentences about your own life with this pattern and practise them with the AI tutor (floating chat button).</p>
        <p class="ni-meta">Listening practice</p>
        <p>Play all examples, close your eyes, and repeat each sentence after the voice. If you miss a word, play it again — do not read first.</p>
        <p class="ni-meta">Mini-quiz — check yourself</p><div class="ni-quiz-box"></div>
        <p class="ni-meta">Revision</p>
        <p>Revise for 5 minutes tomorrow. After 3 days, say the examples without looking. After 7 days, teach the pattern to someone else in simple words. Bookmark this lesson if you want to return to it quickly.</p>`;
      const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
      const idx = LESSONS.indexOf(lesson);
      const actions = document.createElement("div"); actions.className = "ni-actions";
      const bookmarkBtn = btn(bookmarks.has(lesson.id) ? "🔖 Bookmarked ✓" : "🔖 Bookmark", "", () => {
        if (bookmarks.has(lesson.id)) bookmarks.delete(lesson.id); else bookmarks.add(lesson.id);
        saveBookmarks(); bookmarkBtn.textContent = bookmarks.has(lesson.id) ? "🔖 Bookmarked ✓" : "🔖 Bookmark"; renderList();
      });
      actions.append(
        btn("🔊 Listen to all examples", "primary", () => speakEn(lesson.examples.map((e) => e[0]).join(" "), status)),
        btn("🔊 Hindi meanings", "", () => speakHi(lesson.examples.map((e) => e[1]).join(" "), status)),
        bookmarkBtn,
        btn(done.has(lesson.id) ? "✓ Lesson complete" : "Mark lesson complete ✓", "", (e) => {
          done.add(lesson.id); store.set("100ni-big-lessons-4-v1", [...done]);
          e.target.textContent = "✓ Lesson complete"; activity("lesson", "Advanced lesson: " + lesson.title); renderList();
          window.NI_STAGE?.refresh();
        }),
        btn("Next lesson →", "primary", () => openLesson(LESSONS[(idx + 1) % LESSONS.length]))
      );
      view.append(actions, status);
      const box = $(".ni-quiz-box", view);
      const [question, options, correct, explain] = lesson.quiz;
      const q = document.createElement("p"); q.textContent = question;
      const fb = document.createElement("p"); fb.className = "ni-status";
      box.append(q);
      shuffle(options.map((t, i) => ({ t, ok: i === correct }))).forEach((o) => {
        const b = btn(o.t, "", () => {
          $$("button", box).forEach((x) => { x.disabled = true; if (x.textContent === options[correct]) x.classList.add("answer-correct"); });
          if (!o.ok) b.classList.add("answer-wrong");
          fb.textContent = (o.ok ? "✓ Correct! " : "Not quite. ") + explain;
        });
        b.style.display = "block"; b.style.margin = "8px 0"; b.style.textAlign = "left"; b.style.width = "100%"; b.style.minHeight = "52px";
        box.append(b);
      });
      box.append(fb);
      view.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const renderList = () => {
      const query = ($("#lessonSearch4", el)?.value || "").trim().toLowerCase();
      const level = Number($("#lessonLevel4", el)?.value || 0);
      const topic = $("#lessonTopic4", el)?.value || "";
      const onlyBookmarked = Boolean($("#lessonBookmarked4", el)?.checked);
      const matches = LESSONS.filter((l) =>
        (!level || l.level === level) && (!topic || l.topic === topic) &&
        (!onlyBookmarked || bookmarks.has(l.id)) &&
        (!query || (l.title + " " + l.formula + " " + l.topic).toLowerCase().includes(query)));
      count.textContent = matches.length + " / " + LESSONS.length + " lessons shown · " + done.size + " complete · " + bookmarks.size + " bookmarked";
      list.innerHTML = "";
      if (!matches.length) {
        const empty = document.createElement("p"); empty.className = "ni-status";
        empty.textContent = "No lesson found. Try a different search or filter.";
        list.append(empty); return;
      }
      matches.forEach((lesson) => {
        const b = document.createElement("button"); b.type = "button"; b.dataset.lesson = lesson.id;
        const state = window.NI_STAGE ? window.NI_STAGE.lessonState("big4", lesson.id) : "current";
        b.classList.toggle("ni-locked-item", state === "locked");
        b.innerHTML = `<b>${state === "done" ? "✓ " : state === "locked" ? "🔒 " : "▶ "}${bookmarks.has(lesson.id) ? "🔖 " : ""}${esc(lesson.title)}</b><small>${state === "locked" ? "Locked · Level " + lesson.level + " · " + esc(lesson.topic) + " · Complete the previous lesson to open this one" : "Level " + lesson.level + " · " + esc(lesson.topic) + " · " + esc(lesson.formula)}</small>`;
        b.addEventListener("click", () => openLesson(lesson));
        list.append(b);
      });
    };
    ["input", "change"].forEach((ev) => controls.addEventListener(ev, renderList));
    const last = store.get("100ni-last-lesson-v1", null);
    const lastLesson = last && LESSONS.find((l) => l.id === last.id);
    if (lastLesson) {
      continueRow.append(btn("▶ Continue: " + lastLesson.title, "primary", () => openLesson(lastLesson)));
    }
    renderList();
    window.NI_OPEN_LESSON4 = (id) => {
      const lesson = LESSONS.find((l) => l.id === id);
      if (lesson) openLesson(lesson);
    };
    const big = $("#bigLessons");
    if (big) big.after(el); else learn.append(el);
  }

  /* ---------- Options: install-as-app + daily reminder (local only) ---------- */
  let deferredInstall = null;
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); deferredInstall = event; });
  function buildOptions() {
    const tools = $('[data-page="tools"]'); if (!tools || $("#niOptions")) return;
    const el = document.createElement("section"); el.className = "ni-card"; el.id = "niOptions";
    el.innerHTML = `<p class="ni-eyebrow">OPTIONS · SET IT YOUR WAY</p>
      <h2>App and Daily Reminder</h2>
      <p>Put 100NI on your phone home screen like an app, and set a daily practice reminder time. Every setting is saved on this phone only — no account needed.</p>`;
    const status = document.createElement("p"); status.className = "ni-status"; status.setAttribute("role", "status");
    const actions = document.createElement("div"); actions.className = "ni-actions";
    actions.append(btn("⬇ Download app", "primary", async () => {
      const apkUrl = window.NI_CONFIG && window.NI_CONFIG.apkUrl;
      if (apkUrl) {
        status.textContent = "Downloading 100NI… Android may ask you to allow installing from your browser. Tap Allow, then Install.";
        const link = document.createElement("a");
        link.href = apkUrl; link.download = "100NI.apk";
        document.body.append(link); link.click(); link.remove();
      } else if (deferredInstall) {
        let choice = null;
        try { await deferredInstall.prompt(); choice = await deferredInstall.userChoice; } catch { choice = null; }
        status.textContent = choice && choice.outcome === "accepted"
          ? "✓ 100NI is on your home screen. Open it like an app."
          : "No problem. Tap this button any time to install it.";
        deferredInstall = null;
      } else if (window.matchMedia("(display-mode: standalone)").matches) {
        status.textContent = "✓ 100NI is already running like an app.";
      } else {
        status.textContent = "Android Chrome: ⋮ menu → “Add to Home screen / Install app”. iPhone Safari: Share → “Add to Home Screen”.";
      }
    }));
    const reminder = store.get("100ni-reminder-v1", { time: "", dismissedDate: "" });
    const row = document.createElement("div"); row.className = "ni-lesson-controls";
    row.innerHTML = `<label class="ni-check">⏰ Daily reminder time
      <input id="reminderTime4" type="time" value="${esc(reminder.time || "")}" aria-label="Daily reminder time"></label>`;
    const saveRow = document.createElement("div"); saveRow.className = "ni-actions";
    saveRow.append(
      btn("Save reminder", "primary", () => {
        const time = $("#reminderTime4", el)?.value || "";
        store.set("100ni-reminder-v1", { time, dismissedDate: "" });
        status.textContent = time
          ? "✓ After " + time + " every day, opening 100NI will show a practice reminder."
          : "Reminder turned off.";
      }),
      btn("Turn reminder off", "", () => {
        store.set("100ni-reminder-v1", { time: "", dismissedDate: "" });
        const input = $("#reminderTime4", el); if (input) input.value = "";
        status.textContent = "Reminder turned off.";
      })
    );
    el.append(actions, row, saveRow, status);
    const install = $("#installTools");
    if (install) install.before(el); else tools.append(el);
  }
  function buildReminderBanner() {
    const reminder = store.get("100ni-reminder-v1", { time: "", dismissedDate: "" });
    if (!reminder.time) return;
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const [h, m] = reminder.time.split(":").map(Number);
    if (reminder.dismissedDate === today) return;
    if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
    const home = $(".home-v2"); if (!home || $("#niReminderBanner")) return;
    const banner = document.createElement("section");
    banner.className = "ni-card ni-reminder"; banner.id = "niReminderBanner";
    banner.innerHTML = `<p class="ni-eyebrow">⏰ TODAY'S PRACTICE</p>
      <h2>Time for your English practice!</h2>
      <p>Just 10 minutes: one lesson, say a few sentences aloud, and one quiz. Small daily practice is what teaches you to speak.</p>`;
    const actions = document.createElement("div"); actions.className = "ni-actions";
    actions.append(
      btn("Start practising →", "primary", () => {
        const target = $("#moreLessons") || $("#sixtyDayPath");
        if (target && typeof window.navigateToTarget === "function") window.navigateToTarget(target);
        else if (target) target.scrollIntoView({ behavior: "smooth" });
      }),
      btn("Dismiss for today", "", () => {
        store.set("100ni-reminder-v1", { time: reminder.time, dismissedDate: today });
        banner.remove();
      })
    );
    banner.append(actions);
    home.prepend(banner);
  }

  function init() { buildMoreLessons(); buildOptions(); buildReminderBanner(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
