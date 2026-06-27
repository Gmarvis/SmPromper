/* SmPromper — free teleprompter. Vanilla JS, no dependencies. */
(() => {
  "use strict";

  // ---------- Storage keys ----------
  const K_SCRIPTS = "smprompter:scripts";
  const K_SETTINGS = "smprompter:settings";
  const K_LAST = "smprompter:lastId";

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);

  const els = {
    // editor
    titleInput: $("titleInput"),
    scriptInput: $("scriptInput"),
    wordCount: $("wordCount"),
    readTime: $("readTime"),
    scriptList: $("scriptList"),
    newScriptBtn: $("newScriptBtn"),
    deleteScriptBtn: $("deleteScriptBtn"),
    startBtn: $("startBtn"),
    // prompter
    prompter: $("prompter"),
    editor: $("editor"),
    topbar: $("topbar"),
    prompterScroll: $("prompterScroll"),
    prompterText: $("prompterText"),
    controls: $("controls"),
    showControlsBtn: $("showControlsBtn"),
    countdown: $("countdown"),
    countdownNum: $("countdownNum"),
    // control bar
    exitBtn: $("exitBtn"),
    playPauseBtn: $("playPauseBtn"),
    restartBtn: $("restartBtn"),
    speedSlider: $("speedSlider"),
    speedVal: $("speedVal"),
    fontSlider: $("fontSlider"),
    fontVal: $("fontVal"),
    widthSlider: $("widthSlider"),
    widthVal: $("widthVal"),
    mirrorHBtn: $("mirrorHBtn"),
    mirrorVBtn: $("mirrorVBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    // help
    helpBtn: $("helpBtn"),
    helpModal: $("helpModal"),
    closeHelpBtn: $("closeHelpBtn"),
  };

  // ---------- State ----------
  const defaultSettings = {
    speed: 100, // 10..400, maps to px/sec
    fontSize: 64, // px
    width: 85, // % of viewport
    mirrorH: false,
    mirrorV: false,
    countdown: true,
  };

  let settings = loadSettings();
  let scripts = loadScripts();
  let currentId = localStorage.getItem(K_LAST) || null;

  // scroll runtime
  let scrolling = false;
  let rafId = null;
  let lastTs = 0;
  let offset = 0; // px scrolled (positive = moved up)
  let maxOffset = 0;
  let hideControlsTimer = null;

  // ---------- Persistence helpers ----------
  function loadSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(K_SETTINGS));
      return Object.assign({}, defaultSettings, raw || {});
    } catch {
      return Object.assign({}, defaultSettings);
    }
  }
  function saveSettings() {
    localStorage.setItem(K_SETTINGS, JSON.stringify(settings));
  }
  function loadScripts() {
    try {
      const raw = JSON.parse(localStorage.getItem(K_SCRIPTS));
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  function saveScripts() {
    localStorage.setItem(K_SCRIPTS, JSON.stringify(scripts));
  }
  function uid() {
    return "s_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  // ---------- Scripts model ----------
  function currentScript() {
    return scripts.find((s) => s.id === currentId) || null;
  }

  function createScript(title = "", body = "") {
    const s = { id: uid(), title, body, updatedAt: Date.now() };
    scripts.unshift(s);
    currentId = s.id;
    localStorage.setItem(K_LAST, currentId);
    saveScripts();
    return s;
  }

  function deleteCurrentScript() {
    if (!currentId) return;
    scripts = scripts.filter((s) => s.id !== currentId);
    saveScripts();
    if (scripts.length) {
      currentId = scripts[0].id;
    } else {
      createScript();
    }
    localStorage.setItem(K_LAST, currentId);
    renderEditor();
    renderScriptList();
  }

  // Debounced autosave of the editor into the current script.
  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(commitEditor, 250);
  }
  function commitEditor() {
    let s = currentScript();
    if (!s) s = createScript();
    s.title = els.titleInput.value;
    s.body = els.scriptInput.value;
    s.updatedAt = Date.now();
    // keep most-recently-edited at top
    scripts.sort((a, b) => b.updatedAt - a.updatedAt);
    saveScripts();
    renderScriptList();
  }

  // ---------- Editor rendering ----------
  function renderEditor() {
    const s = currentScript();
    els.titleInput.value = s ? s.title : "";
    els.scriptInput.value = s ? s.body : "";
    updateMeta();
  }

  function renderScriptList() {
    const sel = els.scriptList;
    sel.innerHTML = "";
    scripts.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.title.trim() || "Untitled script";
      if (s.id === currentId) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function updateMeta() {
    const text = els.scriptInput.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    els.wordCount.textContent = `${words} ${words === 1 ? "word" : "words"}`;
    // ~140 wpm reading aloud
    const secs = Math.round((words / 140) * 60);
    const m = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, "0");
    els.readTime.textContent = `~${m}:${ss} read time`;
  }

  // ---------- Settings -> UI sync ----------
  function applySettingsToControls() {
    els.speedSlider.value = settings.speed;
    els.speedVal.textContent = settings.speed;
    els.fontSlider.value = settings.fontSize;
    els.fontVal.textContent = settings.fontSize;
    els.widthSlider.value = settings.width;
    els.widthVal.textContent = settings.width;
    els.mirrorHBtn.classList.toggle("active", settings.mirrorH);
    els.mirrorVBtn.classList.toggle("active", settings.mirrorV);
  }

  function applyVisualSettings() {
    els.prompterText.style.fontSize = settings.fontSize + "px";
    els.prompterText.style.width = settings.width + "%";
    els.prompterScroll.classList.toggle("mirror-h", settings.mirrorH);
    els.prompterScroll.classList.toggle("mirror-v", settings.mirrorV);
  }

  // ---------- Prompter ----------
  // speed slider (10..400) -> px/sec. Linear feels good for reading.
  function pxPerSec() {
    return settings.speed;
  }

  function openPrompter() {
    commitEditor();
    const body = els.scriptInput.value.trim();
    els.prompterText.textContent = body || "Your script is empty — add some text in the editor.";

    els.prompter.classList.remove("hidden");
    els.prompter.setAttribute("aria-hidden", "false");
    els.topbar.classList.add("hidden");
    els.editor.classList.add("hidden");
    els.helpBtn.classList.add("hidden");

    applyVisualSettings();
    applySettingsToControls();

    // reset position
    offset = 0;
    setTransform();
    requestAnimationFrame(measure);

    armControlAutoHide();

    if (settings.countdown) {
      runCountdown(() => startScrolling());
    }
  }

  function measure() {
    // distance until the last line passes the reading guide
    const textH = els.prompterText.scrollHeight;
    const viewH = els.prompterScroll.clientHeight;
    maxOffset = Math.max(0, textH - viewH * 0.5);
  }

  function closePrompter() {
    stopScrolling();
    cancelCountdown();
    els.prompter.classList.add("hidden");
    els.prompter.setAttribute("aria-hidden", "true");
    els.topbar.classList.remove("hidden");
    els.editor.classList.remove("hidden");
    els.helpBtn.classList.remove("hidden");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  function setTransform() {
    els.prompterText.style.transform = `translateY(${-offset}px)`;
  }

  function tick(ts) {
    if (!scrolling) return;
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    offset += pxPerSec() * dt;
    if (offset >= maxOffset) {
      offset = maxOffset;
      setTransform();
      stopScrolling();
      return;
    }
    setTransform();
    rafId = requestAnimationFrame(tick);
  }

  function startScrolling() {
    if (scrolling) return;
    measure();
    scrolling = true;
    lastTs = 0;
    els.playPauseBtn.textContent = "❚❚";
    rafId = requestAnimationFrame(tick);
  }

  function stopScrolling() {
    scrolling = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    els.playPauseBtn.textContent = "▶";
  }

  function togglePlay() {
    if (scrolling) stopScrolling();
    else startScrolling();
  }

  function restart() {
    offset = 0;
    setTransform();
    if (!scrolling) {
      // brief auto-start so a restart feels responsive
      startScrolling();
    }
  }

  function nudge(px) {
    offset = Math.max(0, Math.min(maxOffset || Infinity, offset + px));
    setTransform();
  }

  // ---------- Countdown ----------
  let countdownTimer = null;
  function runCountdown(done) {
    cancelCountdown();
    let n = 3;
    els.countdown.classList.remove("hidden");
    els.countdownNum.textContent = n;
    countdownTimer = setInterval(() => {
      n -= 1;
      if (n <= 0) {
        cancelCountdown();
        done();
      } else {
        // retrigger the pop animation
        els.countdownNum.textContent = n;
        els.countdownNum.style.animation = "none";
        void els.countdownNum.offsetWidth;
        els.countdownNum.style.animation = "";
      }
    }, 900);
  }
  function cancelCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = null;
    els.countdown.classList.add("hidden");
  }

  // ---------- Control bar auto-hide ----------
  function armControlAutoHide() {
    showControls();
    clearTimeout(hideControlsTimer);
    hideControlsTimer = setTimeout(hideControls, 3500);
  }
  function showControls() {
    els.controls.classList.remove("faded");
    els.showControlsBtn.classList.add("hidden");
  }
  function hideControls() {
    els.controls.classList.add("faded");
    els.showControlsBtn.classList.remove("hidden");
  }

  // ---------- Setting mutators (shared by sliders + keys) ----------
  function setSpeed(v) {
    settings.speed = clamp(v, 10, 400);
    els.speedSlider.value = settings.speed;
    els.speedVal.textContent = settings.speed;
    saveSettings();
  }
  function setFont(v) {
    settings.fontSize = clamp(v, 24, 160);
    els.fontSlider.value = settings.fontSize;
    els.fontVal.textContent = settings.fontSize;
    els.prompterText.style.fontSize = settings.fontSize + "px";
    measure();
    saveSettings();
  }
  function setWidth(v) {
    settings.width = clamp(v, 40, 100);
    els.widthSlider.value = settings.width;
    els.widthVal.textContent = settings.width;
    els.prompterText.style.width = settings.width + "%";
    measure();
    saveSettings();
  }
  function toggleMirrorH() {
    settings.mirrorH = !settings.mirrorH;
    els.mirrorHBtn.classList.toggle("active", settings.mirrorH);
    els.prompterScroll.classList.toggle("mirror-h", settings.mirrorH);
    saveSettings();
  }
  function toggleMirrorV() {
    settings.mirrorV = !settings.mirrorV;
    els.mirrorVBtn.classList.toggle("active", settings.mirrorV);
    els.prompterScroll.classList.toggle("mirror-v", settings.mirrorV);
    saveSettings();
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      els.prompter.requestFullscreen?.().catch(() => {});
    }
  }
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  // ---------- Events ----------
  function wireEvents() {
    // editor
    els.titleInput.addEventListener("input", () => {
      scheduleSave();
    });
    els.scriptInput.addEventListener("input", () => {
      updateMeta();
      scheduleSave();
    });
    els.newScriptBtn.addEventListener("click", () => {
      commitEditor();
      createScript();
      renderEditor();
      renderScriptList();
      els.titleInput.focus();
    });
    els.deleteScriptBtn.addEventListener("click", () => {
      if (scripts.length <= 1 || confirm("Delete this script? This can't be undone.")) {
        deleteCurrentScript();
      }
    });
    els.scriptList.addEventListener("change", (e) => {
      commitEditor();
      currentId = e.target.value;
      localStorage.setItem(K_LAST, currentId);
      renderEditor();
    });
    els.startBtn.addEventListener("click", openPrompter);

    // prompter controls
    els.exitBtn.addEventListener("click", closePrompter);
    els.playPauseBtn.addEventListener("click", togglePlay);
    els.restartBtn.addEventListener("click", restart);
    els.speedSlider.addEventListener("input", (e) => setSpeed(+e.target.value));
    els.fontSlider.addEventListener("input", (e) => setFont(+e.target.value));
    els.widthSlider.addEventListener("input", (e) => setWidth(+e.target.value));
    els.mirrorHBtn.addEventListener("click", toggleMirrorH);
    els.mirrorVBtn.addEventListener("click", toggleMirrorV);
    els.fullscreenBtn.addEventListener("click", toggleFullscreen);
    els.showControlsBtn.addEventListener("click", armControlAutoHide);

    // reveal controls on activity in prompter
    ["mousemove", "touchstart", "click"].forEach((evt) =>
      els.prompter.addEventListener(evt, () => {
        if (!els.prompter.classList.contains("hidden")) armControlAutoHide();
      })
    );
    window.addEventListener("resize", () => {
      if (!els.prompter.classList.contains("hidden")) measure();
    });

    // help
    els.helpBtn.addEventListener("click", () => els.helpModal.classList.remove("hidden"));
    els.closeHelpBtn.addEventListener("click", () => els.helpModal.classList.add("hidden"));
    els.helpModal.addEventListener("click", (e) => {
      if (e.target === els.helpModal) els.helpModal.classList.add("hidden");
    });

    document.addEventListener("keydown", onKey);
  }

  function onKey(e) {
    // Help modal: Esc closes it.
    if (!els.helpModal.classList.contains("hidden")) {
      if (e.key === "Escape") els.helpModal.classList.add("hidden");
      return;
    }
    // Only handle shortcuts inside the prompter.
    if (els.prompter.classList.contains("hidden")) return;

    // Don't hijack typing (no inputs are focusable in prompter, but be safe).
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;

    const k = e.key;
    let handled = true;
    switch (k) {
      case " ":
      case "Spacebar":
        togglePlay();
        break;
      case "ArrowUp":
        setSpeed(settings.speed + 10);
        break;
      case "ArrowDown":
        setSpeed(settings.speed - 10);
        break;
      case "ArrowRight":
      case "PageDown":
        nudge(window.innerHeight * 0.4);
        break;
      case "ArrowLeft":
      case "PageUp":
        nudge(-window.innerHeight * 0.4);
        break;
      case "+":
      case "=":
        setFont(settings.fontSize + 4);
        break;
      case "-":
      case "_":
        setFont(settings.fontSize - 4);
        break;
      case "r":
      case "R":
      case "Home":
        restart();
        break;
      case "m":
      case "M":
        toggleMirrorH();
        break;
      case "v":
      case "V":
        toggleMirrorV();
        break;
      case "f":
      case "F":
        toggleFullscreen();
        break;
      case "h":
      case "H":
        els.controls.classList.contains("faded") ? showControls() : hideControls();
        break;
      case "Escape":
        closePrompter();
        break;
      default:
        handled = false;
    }
    if (handled) {
      e.preventDefault();
      if (k !== "h" && k !== "H") armControlAutoHide();
    }
  }

  // ---------- Service worker (offline / PWA) ----------
  function registerSW() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("sw.js").catch(() => {});
      });
    }
  }

  // ---------- Init ----------
  function init() {
    if (!scripts.length) {
      createScript(
        "Welcome to SmPromper",
        "Welcome to SmPromper — your free teleprompter.\n\n" +
          "Type or paste your script here, then press Start Prompter.\n\n" +
          "Use the sliders to set speed, font size and width. Hit the ⇄ Mirror " +
          "button if you're reading off teleprompter glass.\n\n" +
          "Press the ? button anytime to see all keyboard shortcuts. " +
          "Space plays and pauses; the up and down arrows change speed.\n\n" +
          "Happy filming!"
      );
    } else if (!currentId || !currentScript()) {
      currentId = scripts[0].id;
    }

    renderScriptList();
    renderEditor();
    applySettingsToControls();
    applyVisualSettings();
    wireEvents();
    registerSW();
  }

  init();
})();
