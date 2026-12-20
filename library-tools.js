(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const STORAGE_KEY = "100ni-bookmarks-v1";
  const readSaved = () => {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(value) ? value.filter(item => item && ["lesson", "story"].includes(item.type) && typeof item.id === "string") : [];
    } catch { return []; }
  };
  let saved = readSaved();
  const writeSaved = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); }
    catch { announce("Your browser could not save this bookmark. Check available device storage."); }
    renderSaved();
  };
  const announce = message => {
    const status = $("#libraryToolsStatus");
    if (status) status.textContent = message;
  };
  const makeButton = (label, className, handler) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", handler);
    return button;
  };
  const addSearch = (parent, id, placeholder, label) => {
    const wrap = document.createElement("label");
    wrap.className = "library-search";
    wrap.htmlFor = id;
    const caption = document.createElement("span");
    caption.textContent = label;
    const input = document.createElement("input");
    input.type = "search";
    input.id = id;
    input.placeholder = placeholder;
    input.autocomplete = "off";
    wrap.append(caption, input);
    parent.insertBefore(wrap, parent.firstChild);
    return input;
  };

  const courseList = $("#courseList");
  const courseSearch = courseList ? addSearch(courseList.parentElement, "lessonSearch", "Search lessons by title or topic…", "FIND A LESSON") : null;
  if (courseSearch) {
    const result = document.createElement("p");
    result.className = "library-search-count";
    result.id = "lessonSearchCount";
    courseList.before(result);
    courseSearch.addEventListener("input", () => {
      const query = courseSearch.value.trim().toLocaleLowerCase();
      let shown = 0;
      courseList.querySelectorAll(".course-row").forEach(row => {
        const match = row.textContent.toLocaleLowerCase().includes(query);
        row.hidden = !match;
        if (match) shown++;
      });
      result.textContent = query ? shown + (shown === 1 ? " lesson found" : " lessons found") : "Browse all lessons in your selected course.";
    });
    result.textContent = "Browse all lessons in your selected course.";
    $("#courseLevelSwitch")?.addEventListener("change", () => {
      courseSearch.value = "";
      courseSearch.dispatchEvent(new Event("input"));
    });
  }

  const storyPicker = $("#storyPicker");
  if (storyPicker) {
    const toolbar = $(".story-toolbar");
    const storySearch = addSearch(toolbar, "storySearch", "Search the story library…", "FIND A STORY");
    storySearch.addEventListener("input", () => {
      const query = storySearch.value.trim().toLocaleLowerCase();
      Array.from(storyPicker.options).forEach(option => {
        option.hidden = !!query && !option.textContent.toLocaleLowerCase().includes(query);
      });
      const selected = storyPicker.selectedOptions[0];
      if (query && selected && selected.hidden) {
        const firstMatch = Array.from(storyPicker.options).find(option => !option.hidden);
        if (firstMatch) {
          storyPicker.value = firstMatch.value;
          storyPicker.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    });
  }

  const lessonView = $("#lessonView");
  const lessonSave = makeButton("☆ Save lesson", "library-save-button", () => {
    const number = Number((($("#lessonEyebrow")?.textContent || "").match(/(\d+)/) || [])[1]);
    const course = $("#courseLevelSwitch")?.value || "beginner";
    if (!number) return announce("Open a lesson first, then save it here.");
    const id = course + ":" + number;
    const existing = saved.findIndex(item => item.type === "lesson" && item.id === id);
    if (existing >= 0) {
      saved.splice(existing, 1);
      announce("Lesson removed from your saved list.");
    } else {
      saved.push({ type: "lesson", id, course, number, title: $("#lessonTitle")?.textContent || "Saved lesson" });
      announce("Lesson saved on this device.");
    }
    writeSaved();
    updateLessonSaveLabel();
  });
  lessonSave.setAttribute("aria-pressed", "false");
  $("#lessonTitle")?.insertAdjacentElement("afterend", lessonSave);

  const storyActions = $(".story-actions");
  const storySave = makeButton("☆ Save story", "library-save-button", () => {
    const id = storyPicker?.value;
    if (!id) return;
    const existing = saved.findIndex(item => item.type === "story" && item.id === id);
    if (existing >= 0) {
      saved.splice(existing, 1);
      announce("Story removed from your saved list.");
    } else {
      saved.push({ type: "story", id, title: $("#storyTitle")?.textContent || storyPicker.selectedOptions[0]?.textContent || "Saved story" });
      announce("Story saved on this device.");
    }
    writeSaved();
    updateStorySaveLabel();
  });
  if (storyActions) storyActions.append(storySave);

  function updateLessonSaveLabel() {
    const number = Number((($("#lessonEyebrow")?.textContent || "").match(/(\d+)/) || [])[1]);
    const course = $("#courseLevelSwitch")?.value || "beginner";
    const active = saved.some(item => item.type === "lesson" && item.id === course + ":" + number);
    lessonSave.textContent = active ? "★ Saved lesson" : "☆ Save lesson";
    lessonSave.setAttribute("aria-pressed", String(active));
  }
  function updateStorySaveLabel() {
    const active = saved.some(item => item.type === "story" && item.id === storyPicker?.value);
    storySave.textContent = active ? "★ Saved story" : "☆ Save story";
    storySave.setAttribute("aria-pressed", String(active));
  }
  $("#courseList")?.addEventListener("click", event => {
    if (event.target.closest(".course-row")) updateLessonSaveLabel();
  });
  $("#courseLevelSwitch")?.addEventListener("change", updateLessonSaveLabel);
  $("#backToLessons")?.addEventListener("click", () => { lessonSave.hidden = true; });
  const observer = lessonView ? new MutationObserver(() => {
    lessonSave.hidden = lessonView.hidden;
    if (!lessonView.hidden) updateLessonSaveLabel();
  }) : null;
  if (observer) observer.observe(lessonView, { attributes: true, attributeFilter: ["hidden"] });
  storyPicker?.addEventListener("change", updateStorySaveLabel);

  const toolsPage = $('[data-page="tools"]');
  const savedPanel = document.createElement("section");
  savedPanel.className = "section saved-library-section";
  savedPanel.id = "savedLibrary";
  savedPanel.setAttribute("aria-labelledby", "savedLibraryTitle");
  savedPanel.innerHTML = '<div class="section-heading"><div><p class="eyebrow">YOUR PERSONAL COLLECTION</p><h2 id="savedLibraryTitle">Saved lessons & stories</h2></div><p class="section-intro">Keep useful lessons and stories close. Bookmarks stay on this device.</p></div><div class="panel saved-library-panel"><div id="savedLibraryList" class="saved-library-list"></div><p id="libraryToolsStatus" class="status-text" role="status" aria-live="polite"></p></div>';
  const progressSection = $("#progressOverview");
  if (progressSection) progressSection.before(savedPanel);
  else if (toolsPage) toolsPage.append(savedPanel);

  function renderSaved() {
    const list = $("#savedLibraryList");
    if (!list) return;
    list.replaceChildren();
    if (!saved.length) {
      const empty = document.createElement("p");
      empty.className = "empty-vocab";
      empty.textContent = "Nothing saved yet. Open a lesson or story and tap Save to build your personal learning list.";
      list.append(empty);
      return;
    }
    saved.forEach(item => {
      const row = document.createElement("div");
      row.className = "saved-library-item";
      const description = document.createElement("div");
      const title = document.createElement("b");
      const locked = item.type === "lesson" && window.NI_STAGE
        && window.NI_STAGE.lessonState("course", item.course + "-" + (item.number - 1)) === "locked";
      title.textContent = (locked ? "🔒 " : "") + item.title;
      const type = document.createElement("small");
      type.textContent = locked ? "Locked · Complete the previous lesson to open this one"
        : item.type === "lesson" ? "Lesson · " + item.course : "Story";
      description.append(title, type);
      const actions = document.createElement("div");
      actions.className = "saved-library-actions";
      actions.append(makeButton("Open", "copy-button", () => openSaved(item)));
      actions.append(makeButton("Remove", "copy-button", () => {
        saved = saved.filter(entry => !(entry.type === item.type && entry.id === item.id));
        writeSaved();
        updateLessonSaveLabel();
        updateStorySaveLabel();
        announce("Saved item removed.");
      }));
      row.append(description, actions);
      list.append(row);
    });
  }
  function openSaved(item) {
    if (item.type === "lesson" && window.NI_STAGE
        && !window.NI_STAGE.canOpenLesson("course", item.course + "-" + (item.number - 1))) return;
    if (item.type === "story") {
      const order = [...storyPicker.options].map((option) => option.value);
      const index = order.indexOf(item.id);
      const level = index >= 11 ? 3 : index >= 6 ? 2 : 1;
      if (window.NI_STAGE && !window.NI_STAGE.canOpenLevel(level, "This story")) return;
      storyPicker.value = item.id;
      storyPicker.dispatchEvent(new Event("change", { bubbles: true }));
      document.querySelector('[data-tab="practice"]')?.click();
      $("#stories")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const selector = $("#courseLevelSwitch");
    selector.value = item.course;
    selector.dispatchEvent(new Event("change", { bubbles: true }));
    const row = Array.from($("#courseList")?.querySelectorAll(".course-row") || []).find(button => Number(button.dataset.lesson) === item.number);
    if (row) row.click();
    document.querySelector('[data-tab="learn"]')?.click();
    updateLessonSaveLabel();
  }
  renderSaved();
  updateStorySaveLabel();
  lessonSave.hidden = true;
})();