/* Progressive-enhancement interactive build-script & flavour-details TUI for profile.sh.
 * Leaves all server-rendered static commands intact in the DOM for accessibility, SEO,
 * reduced-motion visitors, and automated checks.
 */
(function () {
  "use strict";

  var STYLE_ID = "term-tui-styles";
  var INIT_DELAY_MS = 4900;
  var BUILD_HOLD_MS = 1800;
  var STACK_HOLD_MS = 4200;
  var FLAVOUR_INTERVAL_MS = 3800;
  var BAR_WIDTH = 10;

  var BUILD_STAGES = [
    {
      id: "ember-jit",
      label: "ember-jit",
      target: "x86-64 / ARM64 / ThinIR / AOT WASM",
      detail: "@shader GLSL ES 3.00 · 29 IR passes · live sky active",
      duration: 620
    },
    {
      id: "ember-pocket",
      label: "ember-pocket",
      target: "EP-16 / EP-16+ fantasy console",
      detail: "27 playable games · 137k+ lines · 8-voice audio · Web PWA",
      duration: 580
    },
    {
      id: "systems",
      label: "rust+cpp-sys",
      target: "Rust & C++ systems programming",
      detail: "lychee DMA · crossy_cars Bevy/WASM · WebRTC P2P arena",
      duration: 520
    },
    {
      id: "os-vm",
      label: "kernel-os-vm",
      target: "kernel drivers · OS dev · custom VM ISA",
      detail: "Bob-OS bring-up · biobox assembler & virtual machine",
      duration: 540
    },
    {
      id: "security",
      label: "re-sec-lab",
      target: "reverse engineering & x86 assembly",
      detail: "memory introspection · 0x1337 · dropper & security research",
      duration: 500
    },
    {
      id: "hardware",
      label: "teensy-hw",
      target: "Teensy C firmware & circuit design",
      detail: "Cortex-M USB HID passthrough · Rusted-Teensy-Base",
      duration: 480
    },
    {
      id: "modding",
      label: "game-modding",
      target: "Minecraft modding & game modding",
      detail: "custom gameplay hooks · rendering tweaks · runtime tooling",
      duration: 440
    },
    {
      id: "fullstack",
      label: "fullstack-db",
      target: "ReactJS · backend APIs · database design",
      detail: "Pixel Intelligence · Workers/Actix/Go · license auth",
      duration: 520
    },
    {
      id: "niche",
      label: "encode-chain",
      target: "tiny pixel-art encodings & blockchain",
      detail: "SixteenBit RLE packing · compact formats & ledger experiments",
      duration: 460
    }
  ];

  var FLAVOUR_CARDS = [
    {
      code: "01 // COMPILER",
      title: "Ember JIT & @shader",
      summary: "Native JIT backends for x86-64, ARM64, ThinIR, and AOT WASM with 29 IR passes and GLSL shaders running this sunset sky.",
      tags: ["x86-64", "ARM64", "ThinIR", "AOT WASM", "@shader GLSL"]
    },
    {
      code: "02 // CONSOLE",
      title: "Ember Pocket EP-16 / EP-16+",
      summary: "Retro fantasy-console engine powering 27 playable games across 137k+ lines on Web PWA and Linux handhelds.",
      tags: ["27 games", "137k+ LOC", "8-voice audio", "hot reload"]
    },
    {
      code: "03 // MODDING",
      title: "Minecraft & Game Modding",
      summary: "Custom mechanics, runtime patches, physics experiments, and engine tooling across Minecraft and indie sandboxes.",
      tags: ["Minecraft modding", "game modding", "runtime hooks"]
    },
    {
      code: "04 // SECURITY",
      title: "Reverse Engineering & x86 ASM",
      summary: "Low-level binary analysis, x86 assembly reading, DMA memory tooling, and defensive/offensive security research.",
      tags: ["RE", "x86 asm", "DMA", "security research"]
    },
    {
      code: "05 // HARDWARE",
      title: "Teensy C Firmware & Circuits",
      summary: "Bare-metal Teensy microcontroller firmware in C (and Rust), USB HID passthrough, and custom circuit design.",
      tags: ["Teensy 4", "C firmware", "USB HID", "circuit design"]
    },
    {
      code: "06 // LOW-LEVEL",
      title: "Kernel, OS Dev & Custom VM ISA",
      summary: "From-scratch OS boot experiments, kernel driver internals, and bespoke instruction-set architecture + assembler design.",
      tags: ["kernel drivers", "Bob-OS", "custom VM ISA", "biobox"]
    },
    {
      code: "07 // SYSTEMS",
      title: "Rust & C++ Systems",
      summary: "High-performance engines, memory-safe tooling, lock-free utilities, and native plugins where every cycle counts.",
      tags: ["Rust", "C++", "WASM", "Bevy", "benchmarking"]
    },
    {
      code: "08 // FULL-STACK",
      title: "ReactJS, Backend APIs & DB",
      summary: "End-to-end web engineering from ReactJS frontends to Cloudflare Workers, Actix/Go REST APIs, and relational schemas.",
      tags: ["ReactJS", "REST APIs", "database design", "Cloudflare"]
    },
    {
      code: "09 // NICHE",
      title: "Pixel Encodings & Blockchain",
      summary: "Tiny pixel-art focused compression/RLE encodings (SixteenBit) alongside distributed-ledger and blockchain experiments.",
      tags: ["pixel-art RLE", "compact formats", "blockchain"]
    }
  ];

  var STACK_ROWS = [
    ["COMP", "Ember JIT", "x86-64 · ARM64 · ThinIR · WASM · @shader"],
    ["PLAY", "EP-16 / EP-16+", "27 games · 137k+ lines · 8-voice audio"],
    ["MODS", "Game Modding", "Minecraft modding · runtime patches"],
    ["SEC ", "RE & Research", "x86 asm · DMA · binary analysis"],
    ["HW  ", "Teensy & PCB", "C firmware · USB HID · circuit design"],
    ["OS  ", "Kernel & VM", "kernel drivers · Bob-OS · custom VM ISA"],
    ["SYS ", "Rust & C++", "native perf · Bevy · WebRTC · plugins"],
    ["WEB ", "Full-Stack", "ReactJS · backend APIs · database design"],
    ["LAB ", "Niche Formats", "tiny pixel-art RLE · blockchain"]
  ];

  var TICKER_LINES = [
    "tip: switch views below -> [build] [flavour] [stack]",
    "ember-jit: x86-64 & ARM64 emitting live @shader GLSL",
    "ember-pocket: EP-16 / EP-16+ cart runtime ready (27 games)",
    "lab: Minecraft modding, RE/x86 asm, Teensy C & circuits",
    "sys: Rust/C++, kernel drivers, OS dev, custom VM ISA",
    "web: ReactJS full-stack, backend APIs & database schemas",
    "niche: tiny pixel-art RLE encodings & blockchain trials"
  ];

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function makeBar(ratio) {
    var clamped = Math.max(0, Math.min(1, ratio));
    var filled = Math.round(clamped * BAR_WIDTH);
    var out = "[";
    for (var i = 0; i < BAR_WIDTH; i++) {
      out += i < filled ? "\u2588" : "\u2591";
    }
    out += "] " + String(Math.round(clamped * 100)).padStart(3, " ") + "%";
    return out;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      ".terminal.has-tui { display: flex; flex-direction: column; overflow: hidden; }",
      ".terminal.has-tui.tui-static-ready .type, .terminal.has-tui.tui-static-ready .term-line { animation: none !important; opacity: 1 !important; max-width: none !important; transform: none !important; }",
      ".terminal.has-tui .terminal-body {",
      "  overflow-y: auto;",
      "  overscroll-behavior: contain;",
      "  scrollbar-width: thin;",
      "  scrollbar-color: rgba(var(--glow-rgb, 255, 185, 82), .45) rgba(255, 255, 255, .04);",
      "}",
      ".terminal.has-tui .terminal-body::-webkit-scrollbar { width: 6px; height: 6px; }",
      ".terminal.has-tui .terminal-body::-webkit-scrollbar-track { background: rgba(255, 255, 255, .03); }",
      ".terminal.has-tui .terminal-body::-webkit-scrollbar-thumb { background: rgba(var(--glow-rgb, 255, 185, 82), .42); }",
      ".term-tui { margin-top: .95rem; padding-top: .85rem; border-top: 1px dashed rgba(var(--cyan-rgb, 122, 228, 232), .28); font-size: .88em; line-height: 1.5; }",
      ".term-tui[hidden] { display: none; }",
      ".term-tui-cmd { margin: 0 0 .55rem; color: var(--text, #fff6ea); white-space: pre-wrap; word-break: break-word; }",
      ".term-tui-cmd-text { color: var(--text, #fff6ea); }",
      ".term-tui-idle { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .7rem; color: var(--muted, #b6b1c8); font-size: .92em; }",
      ".term-tui-idle-btn {",
      "  appearance: none; border: 1px solid var(--green, #ffb952); background: rgba(var(--glow-rgb, 255, 185, 82), .12);",
      "  color: var(--green, #ffb952); padding: .18rem .52rem; font: inherit; font-size: .86em; font-weight: 600;",
      "  letter-spacing: .04em; text-transform: uppercase; cursor: pointer;",
      "}",
      ".term-tui-idle-btn:hover { background: var(--green, #ffb952); color: #0b0818; }",
      ".term-tui-stages { margin: 0; padding: 0; list-style: none; display: grid; gap: .28rem; }",
      ".term-tui-stage { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: baseline; gap: .1rem .55rem; color: var(--muted, #b6b1c8); }",
      ".term-tui-stage[hidden], .term-tui-stage-detail[hidden], .term-tui-summary[hidden], .term-tui-ticker[hidden] { display: none; }",
      ".term-tui-stage.is-active { color: var(--text, #fff6ea); }",
      ".term-tui-stage.is-done { color: rgba(255, 246, 234, .9); }",
      ".term-tui-badge { font-weight: 600; white-space: nowrap; color: var(--muted, #b6b1c8); font-size: .92em; }",
      ".term-tui-stage.is-active .term-tui-badge { color: var(--green, #ffb952); }",
      ".term-tui-stage.is-done .term-tui-badge { color: var(--cyan, #7ae4e8); }",
      ".term-tui-stage-name { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
      ".term-tui-stage-name strong { color: inherit; font-weight: 600; }",
      ".term-tui-stage-bar { color: var(--green, #ffb952); white-space: pre; font-variant-numeric: tabular-nums; font-size: .86em; letter-spacing: .01em; }",
      ".term-tui-stage.is-done .term-tui-stage-bar { color: rgba(var(--cyan-rgb, 122, 228, 232), .88); }",
      ".term-tui-stage-detail { grid-column: 2 / -1; color: var(--muted, #b6b1c8); font-size: .82em; margin-top: -.04rem; overflow-wrap: anywhere; }",
      ".term-tui-summary { margin: .65rem 0 0; padding: .45rem .6rem; border: 1px solid rgba(var(--cyan-rgb, 122, 228, 232), .3); background: rgba(var(--cyan-rgb, 122, 228, 232), .06); color: var(--cyan, #7ae4e8); font-size: .88em; }",
      ".term-tui-ticker { margin: .45rem 0 0; color: var(--muted, #b6b1c8); font-size: .84em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
      ".term-tui-ticker b { color: var(--pink, #ff5c9e); font-weight: 600; margin-right: .35rem; }",
      ".term-tui-flavour { border: 1px solid rgba(var(--glow-rgb, 255, 185, 82), .28); background: rgba(7, 6, 20, .55); padding: .65rem .75rem; }",
      ".term-tui-flavour-top { display: flex; justify-content: space-between; align-items: center; gap: .5rem; font-size: .78em; letter-spacing: .1em; color: var(--pink, #ff5c9e); margin-bottom: .35rem; }",
      ".term-tui-flavour-top span:last-child { color: var(--cyan, #7ae4e8); font-variant-numeric: tabular-nums; }",
      ".term-tui-flavour-title { margin: 0 0 .35rem; color: var(--green, #ffb952); font-size: 1em; font-weight: 700; }",
      ".term-tui-flavour-copy { margin: 0 0 .5rem; color: rgba(255, 246, 234, .88); font-size: .9em; }",
      ".term-tui-tags { display: flex; flex-wrap: wrap; gap: .28rem; margin: 0; padding: 0; list-style: none; }",
      ".term-tui-tags li { padding: .1rem .38rem; border: 1px solid rgba(255, 255, 255, .14); color: var(--cyan, #7ae4e8); font-size: .76em; }",
      ".term-tui-stack { margin: 0; padding: 0; list-style: none; display: grid; gap: .22rem; font-size: .86em; }",
      ".term-tui-stack li { display: grid; grid-template-columns: 3.1rem minmax(7.4rem, auto) minmax(0, 1fr); gap: .45rem; padding: .18rem .25rem; border-bottom: 1px dotted rgba(255, 255, 255, .09); align-items: baseline; }",
      ".term-tui-stack li:last-child { border-bottom: 0; }",
      ".term-tui-stack-code { color: var(--pink, #ff5c9e); font-weight: 600; }",
      ".term-tui-stack-name { color: var(--green, #ffb952); font-weight: 600; white-space: nowrap; }",
      ".term-tui-stack-desc { color: var(--muted, #b6b1c8); min-width: 0; overflow-wrap: anywhere; }",
      ".term-tui-bar {",
      "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .3rem .4rem;",
      "  padding: .38rem .58rem; border-top: 1px solid var(--line, rgba(255, 185, 82, .2));",
      "  background: rgba(18, 14, 38, .9); font-size: .58rem; letter-spacing: .05em; text-transform: uppercase;",
      "}",
      ".term-tui-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: .22rem; }",
      ".term-tui-sep { width: 1px; height: .8rem; background: rgba(255, 255, 255, .14); margin-inline: .08rem; }",
      ".term-tui-btn {",
      "  appearance: none; border: 1px solid rgba(255, 255, 255, .14); background: rgba(255, 255, 255, .04);",
      "  color: var(--muted, #b6b1c8); padding: .14rem .34rem; font: inherit; font-size: .58rem;",
      "  font-weight: 600; letter-spacing: .04em; text-transform: uppercase; cursor: pointer;",
      "  transition: border-color .15s, color .15s, background .15s;",
      "}",
      ".term-tui-btn:hover { border-color: var(--cyan, #7ae4e8); color: var(--text, #fff6ea); }",
      ".term-tui-btn.is-active { border-color: var(--green, #ffb952); background: rgba(var(--glow-rgb, 255, 185, 82), .16); color: var(--green, #ffb952); }",
      ".term-tui-btn:disabled { opacity: .45; cursor: not-allowed; }",
      ".term-tui-status { color: var(--cyan, #7ae4e8); font-variant-numeric: tabular-nums; white-space: nowrap; }",
      ".term-tui-status.is-paused { color: var(--green, #ffb952); }",
      ".term-tui-status.is-done { color: var(--cyan, #7ae4e8); }",
      "@media (max-width: 620px) {",
      "  .term-tui-stage { grid-template-columns: auto minmax(0, 1fr); }",
      "  .term-tui-stage-bar { grid-column: 2 / -1; }",
      "  .term-tui-stack li { grid-template-columns: 2.9rem minmax(0, 1fr); gap: .15rem .4rem; }",
      "  .term-tui-stack-desc { grid-column: 2 / -1; }",
      "  .term-tui-sep { display: none; }",
      "  .term-tui-bar { padding: .4rem .55rem; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function initTerminalTui() {
    var terminal = document.querySelector(".terminal");
    var body = terminal && terminal.querySelector(".terminal-body");
    if (!terminal || !body || terminal.dataset.tuiReady === "1") return;
    terminal.dataset.tuiReady = "1";

    injectStyles();
    terminal.classList.add("has-tui");

    // Lock a comfortable bounded max-height so the hero doesn't jump while lines stream in.
    var initialHeight = Math.round(body.getBoundingClientRect().height || 300);
    var maxHeight = Math.min(460, Math.max(320, initialHeight + 92));
    body.style.maxHeight = maxHeight + "px";

    var reducedMotion = Boolean(
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );

    var state = {
      started: false,
      autoTour: true,
      view: "build",
      paused: false,
      done: false,
      stageIndex: 0,
      stageProgress: 0,
      flavourIndex: 0,
      tickerIndex: 0,
      cmdText: "./build_profile.sh --verbose",
      cmdChars: 0,
      cmdTyped: false,
      rafId: 0,
      lastTime: 0,
      startTimer: 0,
      phaseTimer: 0,
      tickerTimer: 0,
      userPaused: false
    };

    var tuiRoot = el("div", "term-tui");
    tuiRoot.setAttribute("aria-label", "Interactive profile build monitor");
    body.appendChild(tuiRoot);

    var announce = el("span", "sr-only");
    announce.setAttribute("aria-live", "polite");
    terminal.appendChild(announce);

    // Compact footer controls bar mounted inside .terminal below .terminal-body.
    var bar = el("div", "term-tui-bar");
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Terminal TUI controls");

    var viewGroup = el("div", "term-tui-group");
    viewGroup.setAttribute("role", "tablist");
    viewGroup.setAttribute("aria-label", "TUI view");

    var viewButtons = {};
    ["build", "flavour", "stack"].forEach(function (name) {
      var btn = el("button", "term-tui-btn", name);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("data-tui-view", name);
      btn.setAttribute("aria-selected", name === state.view ? "true" : "false");
      if (name === state.view) btn.classList.add("is-active");
      btn.addEventListener("click", function () {
        switchView(name, true);
      });
      viewButtons[name] = btn;
      viewGroup.appendChild(btn);
    });

    var actionGroup = el("div", "term-tui-group");
    var pauseBtn = el("button", "term-tui-btn", reducedMotion ? "Run" : "Pause");
    pauseBtn.type = "button";
    pauseBtn.setAttribute("aria-label", reducedMotion ? "Run build TUI" : "Pause build animation");
    pauseBtn.setAttribute("aria-pressed", "false");

    var nextBtn = el("button", "term-tui-btn", "Next");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Skip to next stage or detail");

    var replayBtn = el("button", "term-tui-btn", "Replay");
    replayBtn.type = "button";
    replayBtn.setAttribute("aria-label", "Replay build sequence");

    actionGroup.appendChild(pauseBtn);
    actionGroup.appendChild(nextBtn);
    actionGroup.appendChild(replayBtn);

    var statusEl = el("span", "term-tui-status", reducedMotion ? "ready" : "waiting");

    var leftWrap = el("div", "term-tui-group");
    leftWrap.appendChild(viewGroup);
    leftWrap.appendChild(el("span", "term-tui-sep"));
    leftWrap.appendChild(actionGroup);

    bar.appendChild(leftWrap);
    bar.appendChild(statusEl);
    terminal.appendChild(bar);

    function say(text) {
      announce.textContent = text;
    }

    var userScrolledUp = false;
    var programmaticScroll = false;

    function scrollToBottom() {
      programmaticScroll = true;
      body.scrollTop = body.scrollHeight;
      window.requestAnimationFrame(function () {
        programmaticScroll = true;
        body.scrollTop = body.scrollHeight;
        programmaticScroll = false;
      });
    }

    function stickBottom(force) {
      if (force) {
        userScrolledUp = false;
        scrollToBottom();
        return;
      }
      if (!userScrolledUp) {
        scrollToBottom();
      }
    }

    body.addEventListener("scroll", function () {
      if (programmaticScroll) return;
      var dist = body.scrollHeight - body.scrollTop - body.clientHeight;
      userScrolledUp = dist > 48;
    }, { passive: true });

    function stopLoop() {
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      state.lastTime = 0;
    }

    function stopTicker() {
      if (state.tickerTimer) {
        window.clearInterval(state.tickerTimer);
        state.tickerTimer = 0;
      }
    }

    function clearStartTimer() {
      if (state.startTimer) {
        window.clearTimeout(state.startTimer);
        state.startTimer = 0;
      }
    }

    function clearPhaseTimer() {
      if (state.phaseTimer) {
        window.clearTimeout(state.phaseTimer);
        state.phaseTimer = 0;
      }
    }

    function scheduleAutoAdvance(nextView, delayMs) {
      clearPhaseTimer();
      if (!state.autoTour || state.paused || reducedMotion || document.hidden) return;
      state.phaseTimer = window.setTimeout(function () {
        state.phaseTimer = 0;
        if (!state.autoTour || state.paused || reducedMotion || document.hidden) return;
        switchView(nextView, false);
      }, delayMs);
    }

    function setStatus(text, mod) {
      statusEl.textContent = text;
      statusEl.className = "term-tui-status" + (mod ? " " + mod : "");
    }

    function syncControls() {
      Object.keys(viewButtons).forEach(function (name) {
        var active = state.view === name;
        viewButtons[name].classList.toggle("is-active", active);
        viewButtons[name].setAttribute("aria-selected", active ? "true" : "false");
      });

      if (!state.started) {
        pauseBtn.textContent = "Run";
        pauseBtn.setAttribute("aria-label", "Run build TUI");
        pauseBtn.setAttribute("aria-pressed", "false");
        pauseBtn.disabled = false;
      } else if (state.view === "build") {
        if (state.done && !state.autoTour) {
          pauseBtn.textContent = "Run";
          pauseBtn.setAttribute("aria-label", "Run build TUI again");
          pauseBtn.setAttribute("aria-pressed", "false");
          pauseBtn.disabled = false;
        } else {
          pauseBtn.textContent = state.paused ? "Resume" : "Pause";
          pauseBtn.setAttribute("aria-label", state.paused ? "Resume build tour" : "Pause build tour");
          pauseBtn.setAttribute("aria-pressed", state.paused ? "true" : "false");
          pauseBtn.disabled = false;
        }
      } else {
        pauseBtn.textContent = state.paused ? "Resume" : "Pause";
        pauseBtn.setAttribute("aria-label", state.paused ? "Resume tour" : "Pause tour");
        pauseBtn.setAttribute("aria-pressed", state.paused ? "true" : "false");
        pauseBtn.disabled = state.view === "stack" && !state.autoTour;
      }

      nextBtn.disabled = false;
    }

    // Build view DOM refs so animation updates only textContent without rebuilding lists.
    var buildRefs = null;

    function renderIdle() {
      tuiRoot.textContent = "";
      var row = el("div", "term-tui-idle");
      row.appendChild(el("span", "", "profile build ready: 9 subsystems (build · flavour · stack)"));
      var runBtn = el("button", "term-tui-idle-btn", "Run build TUI");
      runBtn.type = "button";
      runBtn.addEventListener("click", function () {
        startBuild(true);
      });
      row.appendChild(runBtn);
      tuiRoot.appendChild(row);
      setStatus("idle", "");
      syncControls();
    }

    function renderBuildDom() {
      tuiRoot.textContent = "";
      var cmdP = el("p", "term-tui-cmd");
      var promptSpan = el("span", "prompt", "\u276f ");
      var cmdSpan = el("span", "term-tui-cmd-text", state.cmdTyped ? state.cmdText : state.cmdText.slice(0, state.cmdChars));
      cmdP.appendChild(promptSpan);
      cmdP.appendChild(cmdSpan);
      tuiRoot.appendChild(cmdP);

      var list = el("ul", "term-tui-stages");
      list.setAttribute("aria-label", "Build subsystem checks");
      var rows = BUILD_STAGES.map(function (stage) {
        var li = el("li", "term-tui-stage");
        var badge = el("span", "term-tui-badge", "[    ]");
        var name = el("span", "term-tui-stage-name");
        name.appendChild(el("strong", "", stage.label));
        var barSpan = el("span", "term-tui-stage-bar", "");
        barSpan.setAttribute("aria-hidden", "true");
        var detail = el("span", "term-tui-stage-detail", stage.target + " \u00b7 " + stage.detail);
        detail.hidden = true;
        li.appendChild(badge);
        li.appendChild(name);
        li.appendChild(barSpan);
        li.appendChild(detail);
        list.appendChild(li);
        return { li: li, badge: badge, bar: barSpan, detail: detail };
      });
      tuiRoot.appendChild(list);

      var summary = el("p", "term-tui-summary", "");
      summary.hidden = true;
      tuiRoot.appendChild(summary);

      var ticker = el("p", "term-tui-ticker");
      var tickerLabel = el("b", "", "info");
      var tickerText = document.createTextNode(TICKER_LINES[state.tickerIndex % TICKER_LINES.length]);
      ticker.appendChild(tickerLabel);
      ticker.appendChild(tickerText);
      ticker.hidden = true;
      tuiRoot.appendChild(ticker);

      buildRefs = {
        cmd: cmdSpan,
        rows: rows,
        summary: summary,
        ticker: ticker,
        tickerText: tickerText
      };
      updateBuildDom();
    }

    function updateBuildDom() {
      if (!buildRefs) return;
      buildRefs.cmd.textContent = state.cmdTyped ? state.cmdText : state.cmdText.slice(0, state.cmdChars);

      var total = BUILD_STAGES.length;
      var completed = state.done ? total : state.stageIndex;
      for (var i = 0; i < total; i++) {
        var row = buildRefs.rows[i];
        if (i < completed) {
          row.li.className = "term-tui-stage is-done";
          row.li.hidden = false;
          row.badge.textContent = "[ OK ]";
          row.bar.textContent = makeBar(1);
          row.detail.hidden = false;
        } else if (!state.done && state.cmdTyped && i === state.stageIndex) {
          row.li.className = "term-tui-stage is-active";
          row.li.hidden = false;
          row.badge.textContent = "[ .. ]";
          row.bar.textContent = makeBar(state.stageProgress);
          row.detail.hidden = false;
        } else {
          row.li.className = "term-tui-stage";
          row.li.hidden = true;
          row.detail.hidden = true;
        }
      }

      if (state.done) {
        buildRefs.summary.hidden = false;
        buildRefs.summary.textContent =
          "BUILD OK \u2014 " + total + "/" + total + " subsystems ready · 0 warnings · status: always shipping";
        buildRefs.ticker.hidden = false;
        buildRefs.tickerText.nodeValue = TICKER_LINES[state.tickerIndex % TICKER_LINES.length];
        setStatus(
          state.paused ? "paused" : (state.autoTour && !reducedMotion ? "next: stack" : "ok " + total + "/" + total),
          state.paused ? "is-paused" : "is-done"
        );
      } else {
        buildRefs.summary.hidden = true;
        buildRefs.ticker.hidden = true;
        var pct = Math.round(((state.stageIndex + state.stageProgress) / total) * 100);
        setStatus(state.paused ? "paused " + pct + "%" : pct + "%", state.paused ? "is-paused" : "");
      }
      syncControls();
    }

    function renderFlavourView() {
      buildRefs = null;
      tuiRoot.textContent = "";
      var card = FLAVOUR_CARDS[state.flavourIndex % FLAVOUR_CARDS.length];
      var cmdP = el("p", "term-tui-cmd");
      cmdP.appendChild(el("span", "prompt", "\u276f "));
      var slug = card.title.toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      cmdP.appendChild(el("span", "term-tui-cmd-text", "./profile.sh --inspect " + slug));
      tuiRoot.appendChild(cmdP);

      var box = el("div", "term-tui-flavour");
      var top = el("div", "term-tui-flavour-top");
      top.appendChild(el("span", "", card.code));
      top.appendChild(el("span", "", String((state.flavourIndex % FLAVOUR_CARDS.length) + 1) + "/" + FLAVOUR_CARDS.length));
      box.appendChild(top);
      box.appendChild(el("p", "term-tui-flavour-title", card.title));
      box.appendChild(el("p", "term-tui-flavour-copy", card.summary));

      var tags = el("ul", "term-tui-tags");
      card.tags.forEach(function (tag) {
        tags.appendChild(el("li", "", tag));
      });
      box.appendChild(tags);
      tuiRoot.appendChild(box);

      setStatus(
        state.paused ? "paused " + ((state.flavourIndex % FLAVOUR_CARDS.length) + 1) + "/" + FLAVOUR_CARDS.length
          : "live " + ((state.flavourIndex % FLAVOUR_CARDS.length) + 1) + "/" + FLAVOUR_CARDS.length,
        state.paused ? "is-paused" : ""
      );
      syncControls();
    }

    function renderStackView() {
      buildRefs = null;
      tuiRoot.textContent = "";
      var cmdP = el("p", "term-tui-cmd");
      cmdP.appendChild(el("span", "prompt", "\u276f "));
      cmdP.appendChild(el("span", "term-tui-cmd-text", "ls -la ~/stack"));
      tuiRoot.appendChild(cmdP);

      var list = el("ul", "term-tui-stack");
      list.setAttribute("aria-label", "Skills and focus areas");
      STACK_ROWS.forEach(function (row) {
        var li = el("li");
        li.appendChild(el("span", "term-tui-stack-code", row[0]));
        li.appendChild(el("span", "term-tui-stack-name", row[1]));
        li.appendChild(el("span", "term-tui-stack-desc", row[2]));
        list.appendChild(li);
      });
      tuiRoot.appendChild(list);
      setStatus(
        state.paused ? "paused" : (state.autoTour && !reducedMotion ? "next: flavour" : STACK_ROWS.length + " domains"),
        state.paused ? "is-paused" : "is-done"
      );
      syncControls();
    }

    function startTicker() {
      stopTicker();
      if (reducedMotion || state.paused || document.hidden) return;
      state.tickerTimer = window.setInterval(function () {
        if (state.paused || document.hidden) return;
        if (state.view === "build" && state.done && buildRefs) {
          state.tickerIndex = (state.tickerIndex + 1) % TICKER_LINES.length;
          buildRefs.tickerText.nodeValue = TICKER_LINES[state.tickerIndex];
        } else if (state.view === "flavour") {
          state.flavourIndex = (state.flavourIndex + 1) % FLAVOUR_CARDS.length;
          renderFlavourView();
        }
      }, FLAVOUR_INTERVAL_MS);
    }

    function finishBuild() {
      stopLoop();
      state.done = true;
      state.cmdTyped = true;
      state.cmdChars = state.cmdText.length;
      state.stageIndex = BUILD_STAGES.length;
      state.stageProgress = 1;
      updateBuildDom();
      stickBottom(false);
      startTicker();
      scheduleAutoAdvance("stack", BUILD_HOLD_MS);
    }

    function stepBuild(now) {
      if (state.paused || state.view !== "build" || state.done || document.hidden) {
        state.rafId = 0;
        return;
      }
      if (!state.lastTime) state.lastTime = now;
      var rawDt = now - state.lastTime;
      // Throttle build-step DOM & scroll updates to ~12 Hz instead of 60 Hz forced reflows.
      if (rawDt < 80) {
        state.rafId = window.requestAnimationFrame(stepBuild);
        return;
      }
      var dt = Math.min(180, rawDt);
      state.lastTime = now;

      if (!state.cmdTyped) {
        state.cmdChars = Math.min(state.cmdText.length, state.cmdChars + dt / 26);
        if (state.cmdChars >= state.cmdText.length) {
          state.cmdTyped = true;
        }
        updateBuildDom();
        stickBottom(false);
      } else {
        var stage = BUILD_STAGES[state.stageIndex];
        if (!stage) {
          finishBuild();
          return;
        }
        state.stageProgress += dt / stage.duration;
        if (state.stageProgress >= 1) {
          state.stageIndex += 1;
          state.stageProgress = 0;
          if (state.stageIndex >= BUILD_STAGES.length) {
            finishBuild();
            return;
          }
        }
        updateBuildDom();
        stickBottom(false);
      }
      state.rafId = window.requestAnimationFrame(stepBuild);
    }

    function startBuild(fromUser) {
      clearStartTimer();
      clearPhaseTimer();
      stopLoop();
      stopTicker();
      if (fromUser) terminal.classList.add("tui-static-ready");
      state.started = true;
      state.autoTour = true;
      state.view = "build";
      state.done = false;
      state.paused = false;
      state.userPaused = false;
      state.stageIndex = 0;
      state.stageProgress = 0;
      state.cmdChars = 0;
      state.cmdTyped = false;

      if (reducedMotion && !fromUser) {
        renderIdle();
        return;
      }
      renderBuildDom();
      if (reducedMotion) {
        // Explicit user opt-in under reduced motion: render instant complete output cleanly.
        finishBuild();
        stickBottom(true);
        say("Profile build summary rendered with 9 subsystems.");
        return;
      }
      stickBottom(Boolean(fromUser));
      if (fromUser) say("Running profile build sequence.");
      state.rafId = window.requestAnimationFrame(stepBuild);
    }

    function switchView(name, fromUser) {
      clearStartTimer();
      clearPhaseTimer();
      stopLoop();
      stopTicker();
      if (fromUser) {
        terminal.classList.add("tui-static-ready");
        // Manual tab pick lets the visitor linger on that tab without auto-jumping away.
        state.autoTour = false;
      }
      state.started = true;
      state.view = name;

      if (name === "build") {
        if (!buildRefs && !state.done) {
          startBuild(fromUser);
          return;
        }
        renderBuildDom();
        if (state.done) {
          startTicker();
          scheduleAutoAdvance("stack", BUILD_HOLD_MS);
        } else if (!state.paused && !reducedMotion) {
          state.rafId = window.requestAnimationFrame(stepBuild);
        }
      } else if (name === "stack") {
        renderStackView();
        scheduleAutoAdvance("flavour", STACK_HOLD_MS);
      } else if (name === "flavour") {
        renderFlavourView();
        startTicker();
      }
      stickBottom(Boolean(fromUser));
      if (!fromUser && name === "build") stickBottom(true);
      else if (name === "stack" || name === "flavour") stickBottom(true);
      if (fromUser) say("Switched terminal view to " + name + ".");
    }

    function skipNext() {
      clearStartTimer();
      clearPhaseTimer();
      if (!state.started) {
        startBuild(true);
        return;
      }
      if (state.view === "build") {
        if (state.done) {
          switchView("stack", false);
          say("Switched terminal view to stack.");
          return;
        }
        state.cmdTyped = true;
        state.cmdChars = state.cmdText.length;
        state.stageIndex += 1;
        state.stageProgress = 0;
        if (state.stageIndex >= BUILD_STAGES.length) {
          finishBuild();
          say("Build sequence completed.");
        } else {
          updateBuildDom();
          stickBottom(false);
          say("Skipped to stage " + (state.stageIndex + 1) + " of " + BUILD_STAGES.length + ".");
        }
      } else if (state.view === "stack") {
        switchView("flavour", false);
        say("Switched terminal view to flavour.");
      } else if (state.view === "flavour") {
        state.flavourIndex = (state.flavourIndex + 1) % FLAVOUR_CARDS.length;
        renderFlavourView();
        startTicker();
        say("Showing " + FLAVOUR_CARDS[state.flavourIndex].title + ".");
      }
    }

    function togglePause() {
      if (!state.started || (state.view === "build" && state.done && !state.autoTour)) {
        startBuild(true);
        return;
      }
      state.paused = !state.paused;
      state.userPaused = state.paused;
      if (state.paused) {
        clearPhaseTimer();
        stopLoop();
        stopTicker();
        if (state.view === "build") updateBuildDom();
        else if (state.view === "stack") renderStackView();
        else if (state.view === "flavour") renderFlavourView();
        say("Terminal TUI paused.");
      } else {
        if (state.view === "build") {
          updateBuildDom();
          if (state.done) {
            startTicker();
            scheduleAutoAdvance("stack", BUILD_HOLD_MS);
          } else if (!reducedMotion) {
            state.rafId = window.requestAnimationFrame(stepBuild);
          }
        } else if (state.view === "stack") {
          renderStackView();
          scheduleAutoAdvance("flavour", STACK_HOLD_MS);
        } else if (state.view === "flavour") {
          renderFlavourView();
          startTicker();
        }
        say("Terminal TUI resumed.");
      }
    }

    pauseBtn.addEventListener("click", togglePause);
    nextBtn.addEventListener("click", skipNext);
    replayBtn.addEventListener("click", function () {
      startBuild(true);
    });

    // Clicking inside the terminal body before auto-start launches immediately (without hijacking links).
    body.addEventListener("click", function (event) {
      if (state.started || reducedMotion) return;
      if (event.target && event.target.closest && event.target.closest("a, button")) return;
      startBuild(true);
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearPhaseTimer();
        stopLoop();
        stopTicker();
        return;
      }
      if (!state.started || state.userPaused || reducedMotion) return;
      if (state.view === "build") {
        if (state.done) {
          startTicker();
          scheduleAutoAdvance("stack", BUILD_HOLD_MS);
        } else if (!state.rafId) {
          state.rafId = window.requestAnimationFrame(stepBuild);
        }
      } else if (state.view === "stack") {
        scheduleAutoAdvance("flavour", STACK_HOLD_MS);
      } else if (state.view === "flavour") {
        startTicker();
      }
    });

    if (reducedMotion) {
      renderIdle();
    } else {
      renderIdle();
      state.startTimer = window.setTimeout(function () {
        if (!state.started) startBuild(false);
      }, INIT_DELAY_MS);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initTerminalTui);
  } else {
    initTerminalTui();
  }
})();
