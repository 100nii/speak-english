(function (root) {
  "use strict";

  function cleanEnglish(value) {
    return String(value || "")
      .trim()
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[.!?]+$/g, "")
      .replace(/\s+/g, " ");
  }

  function normalizeRomanHindi(value) {
    const replacements = new Map([
      ["m", "main"], ["mai", "main"], ["mein", "main"],
      ["rha", "raha"], ["rahaa", "raha"], ["rhi", "rahi"], ["rahee", "rahi"],
      ["hu", "hu"], ["hun", "hu"], ["hoon", "hu"],
      ["kaha", "kahan"], ["kha", "kahan"],
      ["nhi", "nahi"], ["nahin", "nahi"], ["ni", "nahi"],
      ["h", "hai"], ["he", "hai"]
    ]);
    return String(value || "")
      .toLowerCase()
      .normalize("NFKC")
      .replace(/[’‘']/g, "")
      .replace(/iikhne/g, "likhne")
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map(word => replacements.get(word) || word)
      .join(" ");
  }

  function compact(value) {
    return normalizeRomanHindi(value).replace(/[^a-z]/g, "");
  }

  const romanPhrases = new Map([
    ["maingharjaharahu", "I'm going home."],
    ["maingharjarahihu", "I'm going home."],
    ["mgharjaharahi", "I'm going home."],
    ["maingharjaarahahu", "I'm going home."],
    ["maingharjaarahai", "I'm going home."],
    ["maingharjaa raha hu", "I'm going home."],
    ["mainghar aagaya", "I've reached home."],
    ["mainghar aagayi", "I've reached home."],
    ["maingharparhu", "I'm at home."],
    ["mainkhana khaarahu", "I'm eating."],
    ["mainkhanakharahu", "I'm eating."],
    ["mujhepyaaslagihai", "I'm thirsty."],
    ["mujhenindaarahihai", "I'm feeling sleepy."],
    ["mujhethakawat ho rahi hai", "I'm feeling tired."],
    ["mainthakgayahu", "I'm tired."],
    ["mainthakgayihu", "I'm tired."],
    ["aajmainbusyhu", "I'm busy today."],
    ["kalmainaaunga", "I'll come tomorrow."],
    ["kalmainaaungi", "I'll come tomorrow."],
    ["mainabhiaarahahu", "I'm coming right now."],
    ["mainabhiaarahihu", "I'm coming right now."],
    ["mujhesamaychahiye", "I need some time."],
    ["mujhethodasamaychahiye", "I need a little time."],
    ["kripyadheereboliye", "Please speak slowly."],
    ["aapdobarabolskteho", "Could you say that again?"],
    ["samajh gaya", "I understand."],
    ["samajh gayi", "I understand."],
    ["koi dikkat nahi", "No problem."],
    ["mgharjaharahu", "I'm going home."],
    ["maingharjaharahu", "I'm going home."],
    ["maingharjarahahu", "I'm going home."],
    ["mgharjarahahu", "I'm going home."],
    ["maingharjarahahu", "I'm going home."],
    ["tumkahanho", "Where are you?"],
    ["aapkahanho", "Where are you?"],
    ["tumkahaho", "Where are you?"],
    ["aapkahaho", "Where are you?"],
    ["mujhebhooklagihai", "I'm hungry."],
    ["kalmiltehain", "See you tomorrow."],
    ["mkalofficenahiaapaunga", "I won't be able to come to the office tomorrow."],
    ["mainkalofficenahiaapaunga", "I won't be able to come to the office tomorrow."],
    ["mujhesamajhnahiaaya", "I didn't understand."],
    ["thodawaitkaro", "Please wait a little."],
    ["mujhegharjanahai", "I want to go home."],
    ["aapkyakarraheho", "What are you doing?"],
    ["aglibaraiselikhnekikoshishkarunga", "I'll try writing it this way next time."],
    ["aglibaraiselikhnekikoshishkarungi", "I'll try writing it this way next time."],
    ["aglibaraiselikhnkikoshishkarunga", "I'll try writing it this way next time."],
    ["aglibaraiselikhnkikoshishkarungi", "I'll try writing it this way next time."],
    ["mainabhinikalpaunga", "I won't be able to come today."],
    ["mujheenglishbolnimushkillagti", "I find speaking English difficult."],
    ["merinaam", "My name is"],
    ["maikamparjaarahahu", "I'm going to work."],
    ["mainkaamparjarahahu", "I'm going to work."],
    ["maingharparhu", "I'm at home."],
    ["mainofficejarahahu", "I'm going to the office."],
    ["mainkaamparjarahahu", "I'm going to work."],
    ["mainthikhu", "I'm fine."],
    ["aapkaiseho", "How are you?"],
    ["kyakarraheho", "What are you doing?"],
    ["mainbusyhu", "I'm busy right now."],
    ["mujhecallkarna", "Please call me."],
    ["mainbaadmecallkarunga", "I'll call you later."],
    ["mainbaadmecallkarungi", "I'll call you later."],
    ["mujhenahipata", "I don't know."],
    ["mujhepatahai", "I know."],
    ["mujheenglishseekhnihai", "I want to learn English."],
    ["mujheyechahiye", "I want this."],
    ["yekitnekahai", "How much does this cost?"],
    ["thodarukjao", "Please wait a moment."],
    ["mujhehelpchahiye", "I need help."],
    ["mainlatehojaunga", "I'll be late."],
    ["mainlatehojaungi", "I'll be late."],
    ["mainrastemainhu", "I'm on my way."],
    ["mainabhiaarahahu", "I'm coming right now."],
    ["koibaatnahi", "No problem."],
    ["maafkaro", "I'm sorry."],
    ["mujhebhisikhnahai", "I want to learn too."],
    ["mujheenglishbolnimushkillagti", "I find speaking English difficult."],
    ["mujhethodimadadchahiye", "I need a little help."],
    ["aapsemilkarachhalaga", "It was nice meeting you."],
    ["mujhesamaynahi", "I don't have time."],
    ["mujhekamkarnahai", "I have to work."],
    ["merahomeworkadhurahai", "My homework is unfinished."],
    ["merahomeworkpuranahihua", "I haven't finished my homework."],
    ["mujhehomeworkkarnahai", "I have to do my homework."],
    ["mainbaadmebaatkarunga", "I'll talk to you later."],
    ["mainbaadmebaatkarungi", "I'll talk to you later."],
    ["kyaaapmerimadadkarsaktehain", "Could you help me?"]
  ]);

  const romanTutor = new Map([
    ["maingharjaharahu", {
      natural: "I'm going home.",
      explanation: "“Ghar ja raha hoon” describes something happening now, so English uses “I'm going”.",
      hindi: "मैं घर जा रहा हूँ।",
      alternative: "I'm heading home."
    }],
    ["maingharjaharahi", {
      natural: "I'm going home.",
      explanation: "“Ghar ja rahi hoon” describes something happening now, so English uses “I'm going”.",
      hindi: "मैं घर जा रही हूँ।",
      alternative: "I'm heading home."
    }],
    ["aglibaraiselikhnekikoshishkarunga", {
      natural: "I'll try writing it this way next time.",
      explanation: "“Koshish karunga” means “I'll try”. Because you mean writing, the natural phrase is “try writing”. For speaking, say “try saying”.",
      hindi: "अगली बार मैं इसे ऐसे लिखने की कोशिश करूँगा।",
      alternative: "I'll do my best to write it this way next time."
    }],
    ["aglibaraiselikhnekikoshishkarungi", {
      natural: "I'll try writing it this way next time.",
      explanation: "“Koshish karungi” means “I'll try”. Because you mean writing, the natural phrase is “try writing”.",
      hindi: "अगली बार मैं इसे ऐसे लिखने की कोशिश करूँगी।",
      alternative: "I'll do my best to write it this way next time."
    }],
    ["mgharjaharahu", {
      natural: "I'm going home.",
      explanation: "“Ghar ja raha hoon” describes something happening now, so “I'm going” is the natural English form.",
      hindi: "मैं घर जा रहा हूँ।",
      alternative: "I'm heading home."
    }],
    ["maingharjaharahu", {
      natural: "I'm going home.",
      explanation: "“Ghar ja raha hoon” describes something happening now, so “I'm going” is the natural English form.",
      hindi: "मैं घर जा रहा हूँ।",
      alternative: "I'm heading home."
    }]
  ]);

  function buildSentenceHelp(input) {
    const original = String(input || "").trim();
    const english = cleanEnglish(original);
    const romanKey = compact(original);
    if (romanTutor.has(romanKey)) return { ...romanTutor.get(romanKey), source: "hinglish" };

    const rules = [
      {
        test: /^(yes[, ]*)?(and )?(my )?homework (is )?(not )?(complete|completed|finished)( yet)?[, ]*(i want|i need) to (have )?(some )?time (to )?(spend|work) on it$/,
        natural: "Yes, and I haven't finished my homework yet. I want to spend some time on it.",
        explanation: "For something that is still unfinished, say “I haven't finished ... yet”. We say “spend time on” a task, or “spend time working on” it.",
        hindi: "हाँ, मेरा होमवर्क अभी पूरा नहीं हुआ है। मैं उस पर थोड़ा समय देना चाहता/चाहती हूँ।",
        alternative: "Yeah, I still have homework to finish, so I need some time to work on it."
      },
      {
        test: /^(my )?homework (is )?(not )?(complete|completed|finished)( yet)?$/,
        natural: "I haven't finished my homework yet.",
        explanation: "For unfinished work, “I haven't finished ... yet” sounds more natural than “my homework is not complete”.",
        hindi: "मेरा होमवर्क अभी पूरा नहीं हुआ है।",
        alternative: "I still have some homework to do."
      },

      {
        test: /^(ok|okay),? got it(,? next time i try (to )?say this)?$/,
        natural: "Okay, got it! I'll try saying this next time.",
        explanation: "You are talking about a future attempt, so “I'll try” sounds right. When practising spoken words, say “try saying”, not “try say”.",
        hindi: "ठीक है, समझ गया! अगली बार मैं इसे बोलने की कोशिश करूँगा।",
        alternative: "Got it! I'll use this next time."
      },
      {
        test: /^i try (to )?say (this )?next time$/,
        natural: "I'll try saying this next time.",
        explanation: "Use “I'll try” for a future action. After “try”, “saying” is the natural form when you mean spoken words.",
        hindi: "अगली बार मैं इसे बोलने की कोशिश करूँगा।",
        alternative: "I'll say it this way next time."
      },
      {
        test: /^i try (to )?write (it )?this way next time$/,
        natural: "I'll try writing it this way next time.",
        explanation: "Because you mean a future attempt, use “I'll try”. “Try writing” is the natural phrase for written words.",
        hindi: "अगली बार मैं इसे ऐसे लिखने की कोशिश करूँगा।",
        alternative: "I'll do my best to write it this way next time."
      },
      {
        test: /^i am agree(?: with (.+))?$/,
        make: match => match[1] ? "I agree with " + match[1] + "." : "I agree.",
        explanation: "In English, “agree” is a verb, so you do not need “am” before it. If you want to name the person, say “I agree with you.”",
        hindi: "मैं सहमत हूँ।",
        alternative: "That makes sense to me."
      },
      {
        test: /^i am not understand$/,
        natural: "I don't understand.",
        explanation: "Use “don't” with the verb “understand”. “Am not understand” is not a natural English structure.",
        hindi: "मुझे समझ नहीं आ रहा है।",
        alternative: "I'm not sure I understand."
      },
      {
        test: /^i didn't (understood|went|saw|came|got)$/,
        make: match => "I didn't " + ({ understood: "understand", went: "go", saw: "see", came: "come", got: "get" }[match[1]]) + ".",
        explanation: "After “didn't”, use the base form of the verb: understand, go, see, come or get.",
        hindi: "मैंने यह नहीं समझा / किया।",
        alternative: "I wasn't able to understand that."
      },
      {
        test: /^i have (\d{1,2}) years?$/,
        make: match => "I'm " + match[1] + " years old.",
        explanation: "In English, age is usually expressed with “I am”, not “I have”.",
        hindi: "अंग्रेज़ी में उम्र बताने के लिए “I am ... years old” कहते हैं।",
        makeAlternative: match => "I'm " + match[1] + " years old."
      },
      {
        test: /^i am (work|study|live) in (.+)$/,
        make: match => "I " + match[1] + " in " + match[2].replace(/\b[a-z]/g, letter => letter.toUpperCase()) + ".",
        explanation: "For a regular fact or routine, use the simple present: “I work”, “I study” or “I live”.",
        hindi: "मैं वहाँ काम करता/करती हूँ, पढ़ता/पढ़ती हूँ या रहता/रहती हूँ।",
        alternative: "I currently " + "$1" + " in " + "$2" + "."
      },
      {
        test: /^i want learn (.+)$/,
        make: match => "I want to learn " + match[1] + ".",
        explanation: "In everyday English, say “want to learn”. The small word “to” is needed after “want”.",
        hindi: "मैं इसे सीखना चाहता/चाहती हूँ।",
        alternative: "I'd like to learn this."
      },
      {
        test: /^i am go(ing)? to (.+)$/,
        make: match => "I'm going to " + match[2] + ".",
        explanation: "Say “I'm going to” when talking about a plan or movement. “I am go” is not natural English.",
        hindi: "मैं वहाँ जा रहा/रही हूँ।",
        alternative: "I'm on my way."
      },
      {
        test: /^i don't know what (.+) mean$/,
        make: match => "I don't know what " + match[1] + " means.",
        explanation: "The natural expression is “what ... means”. This is a common way to say you do not understand a word or phrase.",
        hindi: "मुझे नहीं पता कि इसका क्या मतलब है।",
        alternative: "What does that mean?"
      },
      {
        test: /^can you tell me (.+)$/,
        make: match => "Could you tell me " + match[1] + "?",
        explanation: "“Could you tell me...?” sounds a little softer and more polite in everyday conversation.",
        hindi: "क्या आप मुझे बता सकते हैं?",
        alternative: "Do you know...?"
      }
    ];

    for (const rule of rules) {
      const match = english.match(rule.test);
      if (match) {
        const natural = rule.make ? rule.make(match) : rule.natural;
        return {
          natural: natural.charAt(0).toUpperCase() + natural.slice(1),
          explanation: rule.explanation,
          hindi: rule.hindi,
          alternative: rule.makeAlternative ? rule.makeAlternative(match) : rule.alternative,
          source: "english"
        };
      }
    }

    if (/^(hi|hello|hey|thanks|thank you|good morning|good afternoon|good evening|good night)$/.test(english)) {
      return {
        natural: original,
        explanation: "This is already a natural everyday expression. You can use it as it is.",
        hindi: "यह वाक्य बातचीत में स्वाभाविक है।",
        alternative: "You can use this in everyday conversation.",
        source: "english"
      };
    }

    const translated = romanPhrases.get(romanKey);
    if (translated) {
      return {
        natural: translated,
        explanation: "I understood your Hinglish sentence and changed it into a natural everyday English expression.",
        hindi: original,
        alternative: "Try saying this sentence aloud once or twice.",
        source: "hinglish"
      };
    }

    return {
      natural: original,
      explanation: "I couldn't confidently correct this sentence yet. I don't want to guess and teach you the wrong English. Try a shorter sentence or add a little context.",
      hindi: "आपका मतलब समझने की कोशिश की, लेकिन सही अंग्रेज़ी बताने के लिए थोड़ा और संदर्भ चाहिए।",
      alternative: "You can also write the thought in Hindi or Hinglish.",
      source: "unknown"
    };
  }

  function translateHinglish(input) {
    const key = compact(input);
    const text = romanPhrases.get(key) || null;
    return text ? { text, matched: true } : { text: null, matched: false };
  }

  root.LanguageEngine = {
    normalizeRomanHindi,
    buildSentenceHelp,
    translateHinglish
  };
})(window);
