/* 100NI upgrade-5 — progressive stage unlock + one-by-one lesson path.
   Yogesh (2026-12-20): "sab kuch ek sath nhi; pehle easy/simple cheeje ho,
   jab user complete kar le to agle nayi cheejo ka access mile" and
   "lessons k liye bhi sab ek sath nhi" — within a stage, lessons unlock
   sequentially like a game level map.

   Unlock rule (shown in UI): complete at least 4 lessons of the current
   level (or all, if fewer) AND pass that level's quiz (>=70%, 7/10)
   to unlock the next level. Professional English unlocks after Level 3.
   Existing progress is grandfathered: unlocks are computed from existing
   completions, earned progress is never taken away. Only new key is
   100ni-stage-v1 (quiz passes), included in backup. */
(() => {
  "use strict";

  /* ---------- Pure logic (unit-tested in scripts/check.js) ---------- */
  const LESSONS_NEEDED = 4;
  const QUIZ_PASS_RATIO = 0.7;
  // upgrade-3 big grammar lessons (24) mapped to levels by difficulty.
  const BIG3_LEVELS = [1,1,1,1,1,1, 2,2,2,2, 3,3,3,3, 4,4,4, 5,5,5, 6,6, 7,7];
  const COURSE_LEVELS = { beginner: 1, basic: 2, intermediate: 3, intermediatePlus: 4 };
  const LEVEL_NAMES = { 1:"Foundations — very easy", 2:"Daily Routine", 3:"Past & Future",
    4:"Questions & Requests", 5:"Work English", 6:"Natural Sentences", 7:"Very Hard", 8:"Expert" };

  // items: [{done:boolean}] in path order. Returns ["done"|"current"|"locked"].
  // Sequential: first open, completing one opens the next. Grandfather:
  // everything up to the furthest completed lesson (+ next) stays open.
  function sequentialStates(items, levelUnlocked) {
    let furthestDone = -1;
    items.forEach((item, i) => { if (item.done) furthestDone = i; });
    let currentAssigned = false;
    return items.map((item, i) => {
      if (item.done) return "done";
      const open = levelUnlocked && (i === 0 || items[i - 1].done || i <= furthestDone + 1);
      if (open && !currentAssigned) { currentAssigned = true; return "current"; }
      return open ? "current" : "locked";
    });
  }

  // completedByLevel: {1:n,...} lessons completed per level (all sources).
  // totalByLevel: {1:n,...} lessons available per level.
  // quizPass: {1:true,...}. placementLevel: 1..3 grandfather floor.
  // anyDoneByLevel: level has any completed lesson (grandfather).
  function computeUnlockedLevel({ completedByLevel = {}, totalByLevel = {}, quizPass = {},
                                  placementLevel = 1, anyDoneByLevel = {} } = {}) {
    let unlocked = Math.max(1, Math.min(3, placementLevel || 1));
    // Grandfather: any level with an existing completed lesson stays open.
    for (let level = 1; level <= 8; level++) {
      if (anyDoneByLevel[level]) unlocked = Math.max(unlocked, level);
    }
    for (let level = 1; level < 8; level++) {
      if (level > unlocked && !anyDoneByLevel[level + 1]) break;
      const needed = Math.min(LESSONS_NEEDED, totalByLevel[level] || LESSONS_NEEDED);
      const lessonsOk = (completedByLevel[level] || 0) >= needed;
      const quizOk = Boolean(quizPass[level]);
      if ((lessonsOk && quizOk) || anyDoneByLevel[level + 1]) {
        unlocked = Math.max(unlocked, level + 1);
      } else if (level >= unlocked) break;
    }
    return Math.min(8, unlocked);
  }

  const logic = { LESSONS_NEEDED, QUIZ_PASS_RATIO, BIG3_LEVELS, COURSE_LEVELS,
                  LEVEL_NAMES, sequentialStates, computeUnlockedLevel };
  if (typeof document === "undefined") {
    if (typeof module !== "undefined") module.exports = logic;
    return;
  }

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Progress snapshot from existing keys (never rewritten) ---------- */
  function snapshot() {
    const courseDone = new Set(store.get("100ni-completed-lessons", []));
    const big3Done = new Set(store.get("100ni-big-lessons-v1", []));
    const big4Done = new Set(store.get("100ni-big-lessons-4-v1", []));
    const stage = store.get("100ni-stage-v1", { quizPass: {}, quizBest: {} });
    const quizPass = { ...(stage.quizPass || {}) };
    // Grandfather: a strong Daily Challenge best counts as Level 1 quiz pass.
    const dailyBest = Number(localStorage.getItem("100ni-daily-quiz-best") || 0);
    if (dailyBest >= 4) quizPass[1] = true;
    const placement = store.get("100ni-placement-result", null);
    const placementLevel = placement?.level === "intermediate" ? 3
      : placement?.level === "basic" ? 2 : 1;
    const lessons4 = window.NI_CONTENT?.lessons || [];
    const completedByLevel = {}, totalByLevel = {}, anyDoneByLevel = {};
    const bump = (map, level, n = 1) => { map[level] = (map[level] || 0) + n; };
    Object.entries(COURSE_LEVELS).forEach(([course, level]) => {
      bump(totalByLevel, level, 10);
      for (let i = 0; i < 10; i++) if (courseDone.has(course + "-" + i)) {
        bump(completedByLevel, level); anyDoneByLevel[level] = true;
      }
    });
    BIG3_LEVELS.forEach((level, index) => {
      bump(totalByLevel, level);
      if (big3Done.has(index)) { bump(completedByLevel, level); anyDoneByLevel[level] = true; }
    });
    lessons4.forEach((lesson) => {
      bump(totalByLevel, lesson.level);
      if (big4Done.has(lesson.id)) { bump(completedByLevel, lesson.level); anyDoneByLevel[lesson.level] = true; }
    });
    const unlockedLevel = computeUnlockedLevel({ completedByLevel, totalByLevel, quizPass, placementLevel, anyDoneByLevel });
    return { courseDone, big3Done, big4Done, stage, quizPass, completedByLevel,
             totalByLevel, unlockedLevel, professionalUnlocked: unlockedLevel >= 4 };
  }

  /* ---------- Combined one-by-one lesson path per level ----------
     Order: course lessons first (foundations), then big grammar lessons,
     then advanced lessons. Titles for course/big3 come from the DOM lists
     when available; fallbacks keep the path readable. */
  function pathItems(level, snap) {
    const items = [];
    const course = Object.keys(COURSE_LEVELS).find((c) => COURSE_LEVELS[c] === level);
    if (course) {
      const titles = window.NI_COURSE_TITLES?.[course] || [];
      for (let i = 0; i < 10; i++) items.push({
        source: "course", course, index: i, level,
        title: titles[i] || ("Course lesson " + (i + 1)),
        done: snap.courseDone.has(course + "-" + i)
      });
    }
    BIG3_LEVELS.forEach((lv, index) => {
      if (lv !== level) return;
      items.push({ source: "big3", index, level,
        title: window.NI_BIG3_TITLES?.[index] || ("Grammar lesson " + (index + 1)),
        done: snap.big3Done.has(index) });
    });
    (window.NI_CONTENT?.lessons || []).filter((l) => l.level === level).forEach((lesson) => {
      items.push({ source: "big4", id: lesson.id, level, topic: lesson.topic,
        title: lesson.title, done: snap.big4Done.has(lesson.id) });
    });
    const states = sequentialStates(items, level <= snap.unlockedLevel);
    items.forEach((item, i) => {
      item.state = states[i];
      if (item.topic === "Professional" && !snap.professionalUnlocked && !item.done) item.state = "locked";
      item.unlocked = item.state !== "locked";
    });
    return items;
  }

  function findItem(source, key, snap) {
    for (let level = 1; level <= 8; level++) {
      const item = pathItems(level, snap).find((it) =>
        it.source === source && (source === "big4" ? it.id === key
          : source === "course" ? (it.course + "-" + it.index) === key
          : it.index === key));
      if (item) return item;
    }
    return null;
  }

  /* ---------- Locked message (friendly Hinglish, exact requirement) ---------- */
  let lockedBox = null;
  function requirementText(level, snap) {
    const needed = Math.min(LESSONS_NEEDED, snap.totalByLevel[level] || LESSONS_NEEDED);
    const doneCount = Math.min(snap.completedByLevel[level] || 0, needed);
    const quizDone = Boolean(snap.quizPass[level]);
    return "To unlock Level " + (level + 1) + ": complete " + needed + " Level " + level +
      " lessons (" + doneCount + "/" + needed + " done) and pass the Level " + level +
      " quiz — at least 7 correct out of 10 (" + (quizDone ? "quiz passed ✓" : "quiz still to pass") + ").";
  }
  function showLocked(message) {
    if (!lockedBox) {
      lockedBox = document.createElement("div");
      lockedBox.id = "niLockedBox"; lockedBox.setAttribute("role", "dialog");
      lockedBox.setAttribute("aria-label", "Locked content");
      document.body.append(lockedBox);
    }
    const snap = snapshot();
    lockedBox.innerHTML = "";
    const title = document.createElement("b"); title.textContent = "🔒 This is locked for now";
    const body = document.createElement("p"); body.className = "ni-locked-body";
    body.textContent = message || requirementText(snap.unlockedLevel, snap);
    const row = document.createElement("div"); row.className = "ni-actions";
    const goStage = document.createElement("button");
    goStage.type = "button"; goStage.className = "ni-btn primary";
    goStage.textContent = "▶ See my current stage";
    goStage.addEventListener("click", () => {
      lockedBox.classList.remove("open");
      const target = $("#stageHome") || $("#lessonPath");
      if (target && typeof window.navigateToTarget === "function") window.navigateToTarget(target);
    });
    const close = document.createElement("button");
    close.type = "button"; close.className = "ni-btn"; close.textContent = "Close ✕";
    close.addEventListener("click", () => lockedBox.classList.remove("open"));
    row.append(goStage, close);
    lockedBox.append(title, body, row);
    lockedBox.classList.add("open");
  }

  /* ---------- Public API used by app.js / upgrade-3 / upgrade-4 ---------- */
  const api = {
    logic,
    snapshot,
    unlockedLevel: () => snapshot().unlockedLevel,
    professionalUnlocked: () => snapshot().professionalUnlocked,
    isLevelUnlocked: (level) => level <= snapshot().unlockedLevel,
    // source: "course" key "beginner-0" | "big3" index | "big4" id
    lessonState(source, key) {
      const snap = snapshot();
      const item = findItem(source, key, snap);
      return item ? item.state : "current";
    },
    canOpenLesson(source, key) {
      const snap = snapshot();
      const item = findItem(source, key, snap);
      if (!item) return true;
      if (item.unlocked) return true;
      if (item.topic === "Professional" && !snap.professionalUnlocked) {
        showLocked("Professional English unlocks after you complete Level 3. " +
          requirementText(3, snap));
      } else if (item.level > snap.unlockedLevel) {
        showLocked("This is a Level " + item.level + " lesson. " +
          requirementText(snap.unlockedLevel, snap));
      } else {
        showLocked("Lessons unlock one by one — complete the lesson before this one and it will open. Start with the ▶ lesson.");
      }
      return false;
    },
    canOpenLevel(level, what) {
      const snap = snapshot();
      if (level <= snap.unlockedLevel) return true;
      showLocked((what || "This content") + " is Level " + level + ". " +
        requirementText(snap.unlockedLevel, snap));
      return false;
    },
    canOpenProfessional() {
      const snap = snapshot();
      if (snap.professionalUnlocked) return true;
      showLocked("Professional English unlocks after you complete Level 3. " +
        requirementText(3, snap));
      return false;
    },
    recordQuizResult(levels, score, total) {
      if (!total || total < 10) return false;
      const snap = snapshot();
      const stage = snap.stage;
      stage.quizPass = stage.quizPass || {}; stage.quizBest = stage.quizBest || {};
      let passed = false;
      levels.forEach((level) => {
        const pct = Math.round(score / total * 100);
        if (pct > (stage.quizBest[level] || 0)) stage.quizBest[level] = pct;
        if (score / total >= QUIZ_PASS_RATIO) { stage.quizPass[level] = true; passed = true; }
      });
      store.set("100ni-stage-v1", stage);
      refreshStageUI();
      return passed;
    },
    showLocked,
    requirementText: (level) => requirementText(level, snapshot()),
    pathItems: (level) => pathItems(level, snapshot()),
    refresh: () => refreshStageUI()
  };
  window.NI_STAGE = api;

  /* ---------- Home stage card + lesson path UI ---------- */
  function openItem(item) {
    if (!api.canOpenLesson(item.source,
        item.source === "big4" ? item.id
        : item.source === "course" ? item.course + "-" + item.index : item.index)) return;
    if (item.source === "course") window.NI_OPEN_COURSE?.(item.course, item.index);
    else if (item.source === "big3") window.NI_OPEN_BIG3?.(item.index);
    else window.NI_OPEN_LESSON4?.(item.id);
  }

  function stageCardHTML(snap) {
    const level = snap.unlockedLevel;
    const needed = Math.min(LESSONS_NEEDED, snap.totalByLevel[level] || LESSONS_NEEDED);
    const doneCount = Math.min(snap.completedByLevel[level] || 0, needed);
    const quizDone = Boolean(snap.quizPass[level]);
    const pct = level >= 8 ? 100 : Math.round(((doneCount / needed) * 0.7 + (quizDone ? 0.3 : 0)) * 100);
    const completedChips = [];
    for (let l = 1; l < level; l++) completedChips.push("✓ Level " + l);
    const items = pathItems(level, snap);
    const current = items.find((it) => it.state === "current");
    return { level, needed, doneCount, quizDone, pct, completedChips, current };
  }

  function buildStageHome() {
    const home = $(".home-v2"); if (!home || $("#stageHome")) return;
    const el = document.createElement("section");
    el.className = "ni-card ni-stage-card"; el.id = "stageHome";
    const cards = $(".home-main-cards");
    if (cards) cards.after(el); else home.prepend(el);
    // Stage replaces the old "choose any level" dump on Home.
    const levelCard = $(".home-level-card");
    if (levelCard) levelCard.hidden = true;
    renderStageHome(el);
  }

  function renderStageHome(el) {
    el = el || $("#stageHome"); if (!el) return;
    const snap = snapshot();
    const s = stageCardHTML(snap);
    const nextLevel = Math.min(8, s.level + 1);
    el.innerHTML = `
      <p class="ni-eyebrow">YOUR STAGE · STEP BY STEP</p>
      <h2>Level ${s.level} — ${esc(LEVEL_NAMES[s.level])}</h2>
      ${s.completedChips.length ? `<p class="ni-stage-chips">${s.completedChips.map((c) => `<span>${esc(c)}</span>`).join("")}</p>` : ""}
      <div class="ni-progress" aria-hidden="true"><span style="width:${s.pct}%"></span></div>
      <p class="ni-stage-req">${s.level >= 8
        ? "You have unlocked the highest level — now practise expert English."
        : esc(requirementText(s.level, snap))}</p>
      <p class="ni-meta">Lessons: ${s.doneCount}/${s.needed} · Quiz: ${s.quizDone ? "passed ✓" : "still to pass"}</p>
      <div class="ni-actions">
        <button type="button" class="ni-btn primary" id="stageContinue">▶ ${s.current ? "Continue: " + esc(s.current.title) : "See the lesson path"}</button>
        ${s.level < 8 && !s.quizDone ? `<button type="button" class="ni-btn" id="stageQuiz">Level ${s.level} quiz (7/10 = pass)</button>` : ""}
      </div>
      ${s.level < 8 ? `<button type="button" class="ni-stage-locked-preview" id="stageNextPreview">
        🔒 <b>Level ${nextLevel} — ${esc(LEVEL_NAMES[nextLevel])}</b>
        <small>${esc(requirementText(s.level, snap))}</small>
      </button>` : ""}`;
    $("#stageContinue", el)?.addEventListener("click", () => {
      if (s.current) openItem(s.current);
      else {
        const target = $("#lessonPath");
        if (target && typeof window.navigateToTarget === "function") window.navigateToTarget(target);
      }
    });
    $("#stageQuiz", el)?.addEventListener("click", () => {
      const quiz = $("#levelQuiz");
      if (quiz && typeof window.navigateToTarget === "function") window.navigateToTarget(quiz);
      window.NI_START_STAGE_QUIZ?.(s.level);
    });
    $("#stageNextPreview", el)?.addEventListener("click", () => api.canOpenLevel(nextLevel, "Level " + nextLevel));
  }

  function buildLessonPath() {
    const learn = $("#learn"); if (!learn || $("#lessonPath")) return;
    const el = document.createElement("section");
    el.className = "ni-card"; el.id = "lessonPath";
    const ladder = $("#levelLadder");
    if (ladder) ladder.after(el); else learn.prepend(el);
    renderLessonPath(el);
  }

  function renderLessonPath(el) {
    el = el || $("#lessonPath"); if (!el) return;
    const ladder = $("#levelLadder");
    if (ladder && el.previousElementSibling !== ladder) ladder.after(el);
    const snap = snapshot();
    const level = snap.unlockedLevel;
    const items = pathItems(level, snap);
    const doneCount = items.filter((it) => it.done).length;
    el.innerHTML = `
      <p class="ni-eyebrow">LESSON PATH · ONE BY ONE</p>
      <h2>Level ${level} path — ${doneCount}/${items.length} complete</h2>
      <p>The first lesson is open. Complete one and the next opens automatically. 🔒 lessons show only their title until you reach them.</p>
      <div class="ni-path-list"></div>
      ${level < 8 ? `<button type="button" class="ni-stage-locked-preview" id="pathNextPreview">
        🔒 <b>Level ${level + 1} — ${esc(LEVEL_NAMES[level + 1])}</b>
        <small>${esc(requirementText(level, snap))}</small></button>` : ""}`;
    const list = $(".ni-path-list", el);
    items.forEach((item, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ni-path-item " + item.state;
      const icon = item.state === "done" ? "✓" : item.state === "current" ? "▶" : "🔒";
      b.innerHTML = `<span class="ni-path-icon" aria-hidden="true">${icon}</span>
        <span class="ni-path-title"><b>${i + 1}. ${esc(item.title)}</b>
        <small>${item.state === "done" ? "Complete — you can read it again"
           : item.state === "current" ? "Do this one now"
          : "Locked — complete the previous lesson"}</small></span>`;
      b.setAttribute("aria-label", item.title + " — " + item.state);
      b.addEventListener("click", () => openItem(item));
      list.append(b);
    });
    $("#pathNextPreview", el)?.addEventListener("click", () => api.canOpenLevel(level + 1, "Level " + (level + 1)));
  }

  function collapseSixtyDay() {
    const el = $("#sixtyDayPath"); if (!el || el.dataset.niCollapsed) return;
    el.dataset.niCollapsed = "1";
    el.classList.add("ni-collapsed");
    const toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "ni-btn ni-collapse-toggle";
    toggle.textContent = "Show all 60 days ▾";
    toggle.addEventListener("click", () => {
      const collapsed = el.classList.toggle("ni-collapsed");
      toggle.textContent = collapsed ? "Show all 60 days ▾" : "Hide the day list ▴";
    });
    el.append(toggle);
  }

  function gateTopicLinks() {
    $$(".topic-resource-grid a").forEach((a) => {
      const href = a.getAttribute("href") || "";
      if (/job-interview|workplace|phone-customer/.test(href) && !a.dataset.niGated) {
        a.dataset.niGated = "1";
        a.addEventListener("click", (event) => {
          if (!api.professionalUnlocked()) { event.preventDefault(); api.canOpenProfessional(); }
        });
      }
    });
  }

  function refreshStageUI() {
    renderStageHome();
    renderLessonPath();
  }

  function init() {
    window.NI_RERENDER_COURSES?.();
    buildStageHome();
    buildLessonPath();
    collapseSixtyDay();
    gateTopicLinks();
    // Re-render once other layers have registered titles/openers.
    window.setTimeout(refreshStageUI, 900);
    window.setTimeout(collapseSixtyDay, 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
