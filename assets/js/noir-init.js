// Bootstraps the Neo-Noir Sunset shader background (compiled by Ember Lang's
// own @shader GLSL backend) and wires up the compact mood switcher pill.
(() => {
  const host = document.getElementById("noir-bg");
  if (!host || !window.EmberNoirBG || !window.EMBER_NOIR_SHADER) return;

  const STORAGE_KEY = "segfault-noir-mood";
  const VALID_MOODS = ["dusk", "rain", "rose", "dawn"];
  let initialMood = "dusk";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && VALID_MOODS.includes(saved)) initialMood = saved;
  } catch {}

  const applyThemeAttr = mood => {
    document.documentElement.dataset.noirMood = mood;
  };
  applyThemeAttr(initialMood);

  let bg;
  try {
    bg = window.EmberNoirBG.mount(host, {
      mood: initialMood,
      pixelScale: window.innerWidth < 700 ? 7 : 7,
      maxPixels: window.innerWidth < 700 ? 20000 : 28000,
      scrollDriven: true,
      scrollTimeRange: 18.0,
      interactivePointer: false,
      targetFps: 12,
      idleFps: 3,
      burstFps: 15,
      idleAfter: 2.0,
      interactive: true,
      scrollParallax: 0.22,
      scrim: 0.22,
      vignette: 0.40,
      bloom: 0.28,
      grain: 0,
      onMoodChange: mood => applyThemeAttr(mood),
    });
  } catch (err) {
    if (window.console && console.error) console.error("[EmberNoirBG]", err);
    return;
  }

  window.segfaultNoirBG = bg;

  const dock = document.getElementById("shader-dock");
  if (!dock) return;

  const swatches = [...dock.querySelectorAll("[data-mood]")];
  const pauseBtn = dock.querySelector("[data-shader-pause]");
  const pulseBtn = dock.querySelector("[data-shader-pulse]");
  const collapseBtn = dock.querySelector("[data-shader-collapse]");
  const expandBtn = document.getElementById("shader-dock-open");

  const setActiveMood = mood => {
    if (!VALID_MOODS.includes(mood)) return;
    bg.setMood(mood);
    applyThemeAttr(mood);
    try {
      window.localStorage.setItem(STORAGE_KEY, mood);
    } catch {}
    swatches.forEach(btn => {
      const active = btn.dataset.mood === mood;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };

  setActiveMood(initialMood);

  swatches.forEach(btn => {
    btn.addEventListener("click", () => setActiveMood(btn.dataset.mood));
  });

  if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
      if (bg.isPaused && bg.isPaused()) {
        bg.resume();
        pauseBtn.textContent = "Pause";
        pauseBtn.setAttribute("aria-label", "Pause background shader");
        pauseBtn.setAttribute("aria-pressed", "false");
      } else {
        bg.pause();
        pauseBtn.textContent = "Play";
        pauseBtn.setAttribute("aria-label", "Play background shader");
        pauseBtn.setAttribute("aria-pressed", "true");
      }
    });
  }

  if (pulseBtn) {
    pulseBtn.addEventListener("click", () => {
      bg.pulse(0.28 + Math.random() * 0.44, 0.78 + Math.random() * 0.12);
    });
  }

  if (collapseBtn && expandBtn) {
    collapseBtn.addEventListener("click", () => {
      dock.hidden = true;
      expandBtn.hidden = false;
    });
    expandBtn.addEventListener("click", () => {
      dock.hidden = false;
      expandBtn.hidden = true;
    });
  }
})();
