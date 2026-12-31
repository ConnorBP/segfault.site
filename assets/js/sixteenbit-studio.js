/* Interactive SixteenBit Studio showcase:
 * - Mode 1 (default / mobile-friendly): tiny sixteenbit_encoding.wasm (~50 KB) + HTML5 Canvas editor
 * - Mode 2 (desktop optional): full Bevy 0.12 + bevy_egui SIXTEENBIT Studio WASM build
 * - Live on-chain art loader: reads directly from SixteenbitNFT on Polygon Amoy via eth_call (no backend)
 */
(() => {
  const root = document.getElementById("sixteenbit-workbench");
  if (!root) return;

  const RPC_URL = "https://polygon-amoy-bor-rpc.publicnode.com";
  const SEL_TOKEN_URI = "0xc87b56dd";
  const SIZE = 16;
  const PIXELS = SIZE * SIZE;
  const UNDO_LIMIT = 32;

  const PRESETS = { // the finished characters in the sixteenbit art file, and one single layer
    wizard: [
      "......PP#.......",
      ".....PPEPP...E..",
      "....AAAAAAA.EWE.",
      "...PPPPPPPPP.E..",
      "....###S###..A..",
      "....#E#S#E#..A..",
      "....SSSSSSS..A..",
      ".....SS#SS...A..",
      ".....PPPPP...A..",
      "...SPCCACCPS.A..",
      "....PPAAAPP..A..",
      "....PPCECPP..A..",
      "....PPPPPPP..A..",
      "...PPP...PPP.#..",
      "....##...##.....",
      "................",
    ],
    knight: [
      "......CCC.......",
      ".....WWCWW......",
      "....WWWWWWW..W..",
      "....AAAWAAA..W..",
      "....SWSSSWS..W..",
      "....S#SSS#S..W..",
      "....SSSSSSS..W..",
      ".AAA.SS#SS...W..",
      "ACWCAWWWWWW.AAA.",
      "ACCCACWCWCWA.#..",
      ".ACAAAAWAAA..#..",
      "..#.PPPPPPP..A..",
      "....WW...WW.....",
      "....PP...PP.....",
      "....##...##.....",
      "................",
    ],
    rogue: [
      "......PPP.......",
      ".....PPPPP......",
      "....PPCCCPP.....",
      "....#######.....",
      "....###CCWE.....",
      "....###CCWW.....",
      "....CCCPCCC.....",
      ".....PPWPP...A..",
      "....##CCC##..#..",
      "...S#P#C#P#SWEW.",
      "....##AAA##.EEE.",
      "....PP...PP.WWW.",
      "....PP...PP.....",
      "....#P...P#.....",
      "....##...##.....",
      "................",
    ],
    imp: [
      "................",
      "...A.......A....",
      "...##.....##....",
      "....##CCC##.....",
      "....WECCCWE.....",
      "....WWCCCWW.....",
      "....CCCPCCC.....",
      ".....PPWPP......",
      "....AACCCAA.....",
      "..SCCCCCCCCCS...",
      "....CCAWACC.....",
      "....PPPPPPP.....",
      "....PP...PP.....",
      "....PP...PP.....",
      "...###...###....",
      "................",
    ],
    skeleton: [
      "......PP#.......",
      ".....PPEPP...E..",
      "....AAAAAAA.EWE.",
      "...PPPPPPPPP.E..",
      "....###W###..A..",
      "....#E###E#..A..",
      ".....WWWWW...A..",
      ".....#W#W#...A..",
      "....WWWWWWW..A..",
      "...W.##W##.W.A..",
      "...W.WWWWW.W.A..",
      ".....##W##...A..",
      ".....WWWWW...A..",
      ".....W...W...#..",
      "....WW...WW.....",
      "................",
    ],
    viking: [
      "..W.........W...",
      "..WW.......WW...",
      "...WWAAAAAWW....",
      "....#A###A#..WW.",
      "....CWCCCWC.#WW.",
      "....C#CCC#C.#WA.",
      "....CCCCCCC..AA.",
      "....PPPPPPP..A..",
      "....AACCCAA..A..",
      "...SCCCCCCCS.A..",
      "....CCAWACC..#..",
      "....PPPPPPP..#..",
      "....PP...PP.....",
      "....PP...PP.....",
      "...###...###....",
      "................",
    ],
    mushroom: [
      ".....CCCCC......",
      "....CWCCWCC.....",
      "...CCCWCCCCC....",
      "...AAAAAAAAA....",
      "....WWSSSWW.....",
      "....S#SSS#S.....",
      "....SSASASS.....",
      ".....SSSSS...A..",
      "....AACCCAA..#..",
      "...SACCCCCASWEW.",
      "....CCAAACC.EEE.",
      "....PPPPPPP.WWW.",
      "....PP...PP.....",
      "....AA...AA.....",
      "....##...##.....",
      "................",
    ],
    frog: [
      "....A..A..A.....",
      "....AAAAAAA.....",
      "....AEACAEA..W..",
      "....WW.C.WW..W..",
      "....WECCCWE..W..",
      "....WWCCCWW..W..",
      "....CW#C#WC..W..",
      ".....W#W#W...W..",
      "....AACCCAA.AAA.",
      "...SACCCCCAS.#..",
      "....CCAAACC..#..",
      "....PPPPPPP..A..",
      "....PP...PP.....",
      "....AA...AA.....",
      "....##...##.....",
      "................",
    ],
    crown: [
      "....A..A..A.....",
      "....AAAAAAA.....",
      "....AEACAEA.....",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
    ],
  };

  const CHAR_TO_IDX = { ".": 0, " ": 0, "#": 1, W: 2, S: 3, C: 4, P: 5, E: 6, A: 7 };
  const SLOT_NAMES = ["Empty", "Dark", "Bright", "Skin", "Accent 1", "Accent 2", "Accent 3", "Accent 4"];

  // Fallback palette 0 in case palettes JSON hasn't loaded yet.
  let palettes = [
    {
      id: 0,
      name: "Classic Hero",
      colors: [null, "#1D1626", "#FAF3E0", "#F2C29B", "#D94B43", "#36558F", "#39D9A9", "#F0B440"],
      bg1: "#2C3E58",
      bg2: "#5E435A",
    },
  ];

  // Elements
  const modeButtons = [...root.querySelectorAll("[data-sb-mode]")];
  const litePanel = document.getElementById("sb-mode-lite");
  const bevyPanel = document.getElementById("sb-mode-bevy");
  const bevyMount = document.getElementById("sb-bevy-mount");
  const bevyStatus = document.getElementById("sb-bevy-status");
  const bevyLaunchBtn = document.getElementById("sb-bevy-launch");

  const canvas = document.getElementById("sb-canvas");
  const ctx = canvas.getContext("2d");
  const swatchRow = document.getElementById("sb-swatches");
  const toolButtons = [...root.querySelectorAll("[data-sb-tool]")];
  const paletteSelect = document.getElementById("sb-palette");
  const backdropSelect = document.getElementById("sb-backdrop");
  const presetSelect = document.getElementById("sb-preset");
  const trimInput = document.getElementById("sb-trim");
  const trimVal = document.getElementById("sb-trim-val");
  const mirrorBtn = document.getElementById("sb-mirror");
  const gridBtn = document.getElementById("sb-grid");
  const undoBtn = document.getElementById("sb-undo");
  const redoBtn = document.getElementById("sb-redo");
  const flipBtn = document.getElementById("sb-flip");
  const clearBtn = document.getElementById("sb-clear");
  const wasmBadge = document.getElementById("sb-wasm-badge");

  const hexOut = document.getElementById("sb-hex-out");
  const hexStats = document.getElementById("sb-hex-stats");
  const copyBtn = document.getElementById("sb-copy-hex");
  const decodeInput = document.getElementById("sb-decode-input");
  const decodeBtn = document.getElementById("sb-decode-btn");
  const decodeStatus = document.getElementById("sb-decode-status");

  const heroIdInput = document.getElementById("sb-hero-id");
  const heroLoadBtn = document.getElementById("sb-hero-load");
  const heroRandomBtn = document.getElementById("sb-hero-random");
  const heroStatus = document.getElementById("sb-hero-status");
  const heroMeta = document.getElementById("sb-hero-meta");
  const heroSendBevyBtn = document.getElementById("sb-send-bevy");

  // State
  let wasm = null;
  let pixels = new Uint8Array(PIXELS);
  let selectedColor = 7;
  let tool = "pencil";
  let selectedPalette = 0;
  let backdrop = "dungeon";
  let trim = 0;
  let mirrorX = false;
  let showGrid = true;
  let drawing = false;
  let undoStack = [];
  let redoStack = [];
  let collection = null; // { nft, supply, current } once known
  let lastRleBytes = new Uint8Array([0]);
  let lastHeroInfo = null;
  let bevyFrame = null;

  function parsePreset(rows) {
    const out = new Uint8Array(PIXELS);
    for (let y = 0; y < SIZE; y++) {
      const row = rows[y] || "";
      for (let x = 0; x < SIZE; x++) {
        out[y * SIZE + x] = CHAR_TO_IDX[row[x]] ?? 0;
      }
    }
    return out;
  }

  function pushUndo() {
    undoStack.push(new Uint8Array(pixels));
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    redoStack = [];
    syncUndoButtons();
  }

  function syncUndoButtons() {
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  function hexToRgb(hex) {
    const clean = (hex || "#000000").replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }

  function rgbLerp(a, b, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(a[0] + (b[0] - a[0]) * k);
    const g = Math.round(a[1] + (b[1] - a[1]) * k);
    const bl = Math.round(a[2] + (b[2] - a[2]) * k);
    return `rgb(${r},${g},${bl})`;
  }

  function getPalette() {
    return palettes[selectedPalette] || palettes[0];
  }

  function drawBackdrop(pxSize) {
    const pal = getPalette();
    if (backdrop === "none") {
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? "#181326" : "#221b35";
          ctx.fillRect(x * pxSize, y * pxSize, pxSize, pxSize);
        }
      }
      return;
    }
    const c1 = hexToRgb(pal.bg1);
    const c2 = hexToRgb(pal.bg2);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (backdrop === "gradient") {
          ctx.fillStyle = rgbLerp(c1, c2, y / (SIZE - 1));
        } else if (backdrop === "spotlight") {
          const cx = SIZE / 2 - 0.5;
          const dx = (x - cx) / (SIZE * 0.65);
          const dy = (y - cx) / (SIZE * 0.65);
          ctx.fillStyle = rgbLerp(c2, c1, Math.min(1, Math.sqrt(dx * dx + dy * dy)));
        } else if (backdrop === "horizon") {
          ctx.fillStyle = y < 12 ? pal.bg1 : pal.bg2;
        } else {
          // Dungeon bricks: matches SixteenbitArt.sol (6x8 tile)
          const ty = y % 8;
          const tx = x % 6;
          const mortar = ty === 0 || ty === 4 || (ty < 4 && tx === 0) || (ty >= 4 && tx === 3);
          ctx.fillStyle = mortar ? pal.bg2 : pal.bg1;
        }
        ctx.fillRect(x * pxSize, y * pxSize, pxSize, pxSize);
      }
    }
  }

  function renderCanvas() {
    const pxSize = canvas.width / SIZE;
    const pal = getPalette();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackdrop(pxSize);

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const idx = pixels[y * SIZE + x];
        if (idx > 0 && pal.colors[idx]) {
          ctx.fillStyle = pal.colors[idx];
          ctx.fillRect(x * pxSize, y * pxSize, pxSize, pxSize);
        }
        if (y < trim) {
          ctx.fillStyle = "rgba(255, 60, 80, 0.28)";
          ctx.fillRect(x * pxSize, y * pxSize, pxSize, pxSize);
          ctx.strokeStyle = "rgba(255, 92, 158, 0.7)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x * pxSize + 3, y * pxSize + 3);
          ctx.lineTo((x + 1) * pxSize - 3, (y + 1) * pxSize - 3);
          ctx.moveTo((x + 1) * pxSize - 3, y * pxSize + 3);
          ctx.lineTo(x * pxSize + 3, (y + 1) * pxSize - 3);
          ctx.stroke();
        }
      }
    }

    if (showGrid) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < SIZE; i++) {
        const pos = Math.round(i * pxSize) + 0.5;
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
      }
      ctx.stroke();
    }
  }

  function bytesToHex(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, "0");
    return s;
  }

  function hexToBytes(hex) {
    const clean = (hex || "").trim().toLowerCase().replace(/^0x/, "").replace(/\s+/g, "");
    if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) return null;
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    return out;
  }

  // Exact Mirror-RLE v3 fallback in JS if WASM failed to load.
  function decodeHeaderJS(b) {
    const hi = b >> 4;
    const lo = b & 0x0f;
    if (hi + lo <= 15) return { sym: false, left: hi, encW: lo };
    return { sym: true, left: 15 - hi, encW: 16 - lo };
  }

  function encodeRleJS(src, vTrim) {
    let minX = SIZE - 1;
    let maxX = 0;
    for (let y = vTrim; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        if (src[y * SIZE + x] !== 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    if (minX > maxX) return new Uint8Array([0]);
    const encW = maxX - minX;
    const realW = encW + 1;
    let sym = encW >= 1;
    if (sym) {
      outer: for (let y = vTrim; y < SIZE; y++) {
        for (let dx = 0; dx < Math.floor(realW / 2); dx++) {
          if (src[y * SIZE + minX + dx] !== src[y * SIZE + maxX - dx]) {
            sym = false;
            break outer;
          }
        }
      }
    }
    const decodeW = sym ? Math.ceil(realW / 2) : realW;
    const runs = [];
    for (let y = vTrim; y < SIZE; y++) {
      for (let dx = 0; dx < decodeW; dx++) {
        const c = src[y * SIZE + minX + dx] & 7;
        const last = runs[runs.length - 1];
        if (last && last.c === c && last.len < 32) last.len++;
        else runs.push({ c, len: 1 });
      }
    }
    while (runs.length && runs[runs.length - 1].c === 0) runs.pop();
    const header = sym ? (((15 - minX) << 4) | ((16 - encW) & 0x0f)) : ((minX << 4) | (encW & 0x0f));
    const out = new Uint8Array(1 + runs.length);
    out[0] = header;
    for (let i = 0; i < runs.length; i++) out[1 + i] = (runs[i].c << 5) | (runs[i].len - 1);
    return out;
  }

  function encodeCurrent() {
    let bytes;
    let headerInfo;
    if (wasm) {
      const mem = new Uint8Array(wasm.memory.buffer);
      mem.set(pixels, wasm.in_pixels_ptr());
      const len = wasm.encode_rle(trim);
      const outPtr = wasm.out_rle_ptr();
      bytes = new Uint8Array(wasm.memory.buffer, outPtr, len).slice();
      const packed = wasm.decode_header(bytes[0] || 0);
      headerInfo = {
        sym: Boolean((packed >>> 16) & 1),
        left: (packed >>> 8) & 0xff,
        encW: packed & 0xff,
      };
    } else {
      bytes = encodeRleJS(pixels, trim);
      headerInfo = decodeHeaderJS(bytes[0] || 0);
    }
    lastRleBytes = bytes;
    const hex = bytesToHex(bytes);
    const saved = Math.max(0, Math.round((1 - bytes.length / 256) * 100));
    hexOut.textContent = hex;
    const modeTag = headerInfo.sym ? "SYM" : "ASYM";
    hexStats.textContent = `${modeTag} · off=${headerInfo.left} w=${headerInfo.encW + 1} · ${bytes.length} B (${saved}% smaller than raw 256 B)`;
    if (bevyFrame && heroSendBevyBtn) heroSendBevyBtn.disabled = false;
  }

  // The "how it works" section below (sixteenbit-explain.js) can follow what is drawn here.
  function announce() {
    root.sixteenbitCanvas = { pixels: pixels.slice(), trim, palette: selectedPalette };
    document.dispatchEvent(new CustomEvent("sixteenbit:canvas"));
  }

  function refresh() {
    renderCanvas();
    encodeCurrent();
    announce();
  }

  function renderSwatches() {
    const pal = getPalette();
    swatchRow.textContent = "";
    for (let i = 0; i < 8; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sb-swatch" + (i === selectedColor ? " is-active" : "") + (i === 0 ? " is-empty" : "");
      btn.title = `${i}: ${SLOT_NAMES[i]}${pal.colors[i] ? " " + pal.colors[i] : ""}`;
      btn.setAttribute("aria-label", btn.title);
      btn.setAttribute("aria-pressed", String(i === selectedColor));
      if (i > 0 && pal.colors[i]) btn.style.background = pal.colors[i];
      btn.addEventListener("click", () => {
        selectedColor = i;
        if (tool === "eraser") setTool("pencil");
        renderSwatches();
      });
      swatchRow.appendChild(btn);
    }
  }

  function setTool(next) {
    tool = next;
    toolButtons.forEach(b => {
      const active = b.dataset.sbTool === next;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

  function floodFill(sx, sy, target, replacement) {
    if (target === replacement) return;
    const stack = [[sx, sy]];
    while (stack.length) {
      const [x, y] = stack.pop();
      if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) continue;
      if (pixels[y * SIZE + x] !== target) continue;
      pixels[y * SIZE + x] = replacement;
      stack.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
  }

  function cellFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((ev.clientX - rect.left) / rect.width) * SIZE);
    const y = Math.floor(((ev.clientY - rect.top) / rect.height) * SIZE);
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return null;
    return [x, y];
  }

  function paintAt(x, y, isStart) {
    const paintVal = tool === "eraser" ? 0 : selectedColor;
    if (tool === "fill") {
      if (!isStart) return;
      pushUndo();
      floodFill(x, y, pixels[y * SIZE + x], paintVal);
      if (mirrorX) floodFill(SIZE - 1 - x, y, pixels[y * SIZE + (SIZE - 1 - x)], paintVal);
      refresh();
      return;
    }
    if (isStart) pushUndo();
    const idx = y * SIZE + x;
    const changed = pixels[idx] !== paintVal;
    pixels[idx] = paintVal;
    if (mirrorX) pixels[y * SIZE + (SIZE - 1 - x)] = paintVal;
    if (changed || mirrorX) refresh();
  }

  canvas.addEventListener("pointerdown", ev => {
    ev.preventDefault();
    const cell = cellFromEvent(ev);
    if (!cell) return;
    drawing = true;
    canvas.setPointerCapture(ev.pointerId);
    paintAt(cell[0], cell[1], true);
  });
  canvas.addEventListener("pointermove", ev => {
    if (!drawing) return;
    const cell = cellFromEvent(ev);
    if (cell) paintAt(cell[0], cell[1], false);
  });
  const endDraw = () => { drawing = false; };
  canvas.addEventListener("pointerup", endDraw);
  canvas.addEventListener("pointercancel", endDraw);

  toolButtons.forEach(b => b.addEventListener("click", () => setTool(b.dataset.sbTool)));

  paletteSelect.addEventListener("change", () => {
    selectedPalette = Number(paletteSelect.value) || 0;
    renderSwatches();
    renderCanvas();
    announce();
  });
  backdropSelect.addEventListener("change", () => {
    backdrop = backdropSelect.value;
    renderCanvas();
  });
  presetSelect.addEventListener("change", () => {
    const rows = PRESETS[presetSelect.value];
    if (!rows) return;
    pushUndo();
    pixels = parsePreset(rows);
    trim = 0;
    trimInput.value = "0";
    trimVal.textContent = "0";
    refresh();
  });
  trimInput.addEventListener("input", () => {
    trim = Number(trimInput.value) || 0;
    trimVal.textContent = String(trim);
    refresh();
  });
  mirrorBtn.addEventListener("click", () => {
    mirrorX = !mirrorX;
    mirrorBtn.classList.toggle("is-active", mirrorX);
    mirrorBtn.setAttribute("aria-pressed", String(mirrorX));
    mirrorBtn.textContent = mirrorX ? "Mirror X: On" : "Mirror X: Off";
  });
  gridBtn.addEventListener("click", () => {
    showGrid = !showGrid;
    gridBtn.classList.toggle("is-active", showGrid);
    gridBtn.setAttribute("aria-pressed", String(showGrid));
    renderCanvas();
  });
  undoBtn.addEventListener("click", () => {
    if (!undoStack.length) return;
    redoStack.push(new Uint8Array(pixels));
    pixels = undoStack.pop();
    syncUndoButtons();
    refresh();
  });
  redoBtn.addEventListener("click", () => {
    if (!redoStack.length) return;
    undoStack.push(new Uint8Array(pixels));
    pixels = redoStack.pop();
    syncUndoButtons();
    refresh();
  });
  flipBtn.addEventListener("click", () => {
    pushUndo();
    const next = new Uint8Array(PIXELS);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) next[y * SIZE + (SIZE - 1 - x)] = pixels[y * SIZE + x];
    }
    pixels = next;
    refresh();
  });
  clearBtn.addEventListener("click", () => {
    pushUndo();
    pixels = new Uint8Array(PIXELS);
    refresh();
  });

  copyBtn.addEventListener("click", () => {
    const val = hexOut.textContent || "";
    const orig = copyBtn.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).then(() => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => { copyBtn.textContent = orig; }, 1400);
      }).catch(() => {});
    }
  });

  decodeBtn.addEventListener("click", () => {
    const raw = hexToBytes(decodeInput.value);
    if (!raw) {
      decodeStatus.textContent = "Enter even-length hex bytes (e.g. bae001e5c0e080).";
      decodeStatus.dataset.error = "true";
      return;
    }
    if (wasm && raw.length <= 512) {
      const mem = new Uint8Array(wasm.memory.buffer);
      mem.set(raw, wasm.in_rle_ptr());
      const rc = wasm.decode_rle(raw.length, trim);
      if (rc !== 0) {
        decodeStatus.textContent = "WASM decoder rejected payload.";
        decodeStatus.dataset.error = "true";
        return;
      }
      pushUndo();
      pixels = new Uint8Array(wasm.memory.buffer, wasm.out_pixels_ptr(), PIXELS).slice();
    } else {
      const h = decodeHeaderJS(raw[0]);
      const realW = h.encW + 1;
      const decodeW = h.sym ? Math.ceil(realW / 2) : realW;
      const next = new Uint8Array(PIXELS);
      let dx = 0;
      let y = trim;
      for (let i = 1; i < raw.length; i++) {
        const c = raw[i] >> 5;
        const len = (raw[i] & 0x1f) + 1;
        for (let k = 0; k < len; k++) {
          if (y >= SIZE) break;
          if (c !== 0) {
            const lx = h.left + dx;
            if (lx < SIZE) next[y * SIZE + lx] = c;
            if (h.sym) {
              const rx = h.left + (realW - 1 - dx);
              if (rx < SIZE && rx !== lx) next[y * SIZE + rx] = c;
            }
          }
          dx++;
          if (dx === decodeW) { dx = 0; y++; }
        }
      }
      pushUndo();
      pixels = next;
    }
    decodeStatus.textContent = `Decoded ${raw.length} B with trim=${trim}.`;
    decodeStatus.dataset.error = "false";
    presetSelect.value = "";
    refresh();
  });

  // ---- On-chain RPC loader (Polygon Amoy, zero backend) ----
  async function rpcCall(to, data) {
    const res = await fetch(RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_call",
        params: [{ to, data }, "latest"],
      }),
    });
    const json = await res.json();
    if (json.error) throw new Error(json.error.message || "RPC call failed");
    return json.result;
  }

  function decodeAbiString(hex) {
    const clean = (hex || "").replace(/^0x/, "");
    if (clean.length < 128) throw new Error("Unexpected ABI string payload");
    const len = parseInt(clean.slice(64, 128), 16);
    const bodyHex = clean.slice(128, 128 + len * 2);
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = parseInt(bodyHex.slice(i * 2, i * 2 + 2), 16);
    return new TextDecoder("utf-8").decode(bytes);
  }

  function base64ToUtf8(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8").decode(bytes);
  }

  function mapBackdropName(name) {
    const n = (name || "").toLowerCase();
    if (n.includes("brick") || n.includes("dungeon")) return "dungeon";
    if (n.includes("spot")) return "spotlight";
    if (n.includes("horizon")) return "horizon";
    return "gradient";
  }

  function parseHeroSvg(svgText, paletteObj) {
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const colorMap = new Map();
    if (paletteObj) {
      for (let i = 1; i <= 7; i++) {
        if (paletteObj.colors[i]) colorMap.set(paletteObj.colors[i].toLowerCase(), i);
      }
    }
    const next = new Uint8Array(PIXELS);
    const groups = [...doc.querySelectorAll("g")];
    const target = groups.length ? groups[groups.length - 1] : doc.querySelector("svg");
    if (!target) return next;

    // Parse optional transform="translate(tx ty) scale(-1 1)"
    let tx = 0;
    let ty = 0;
    let flip = false;
    const tf = target.getAttribute("transform") || "";
    const trMatch = tf.match(/translate\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/);
    if (trMatch) {
      tx = Math.round(Number(trMatch[1]));
      ty = Math.round(Number(trMatch[2]));
    }
    if (/scale\(\s*-1/.test(tf)) flip = true;

    for (const r of target.querySelectorAll("rect")) {
      const fill = (r.getAttribute("fill") || "").toLowerCase();
      if (!fill.startsWith("#")) continue;
      const cIdx = colorMap.get(fill);
      if (!cIdx) continue;
      const rx = Number(r.getAttribute("x") || 0);
      const ry = Number(r.getAttribute("y") || 0);
      const rw = Number(r.getAttribute("width") || 1);
      const rh = Number(r.getAttribute("height") || 1);
      for (let yy = 0; yy < rh; yy++) {
        for (let xx = 0; xx < rw; xx++) {
          const sx = rx + xx;
          const sy = ry + yy;
          const fx = tx + (flip ? -sx - 1 : sx); // flipped, the cell from sx to sx + 1 ends up left of tx - sx
          const fy = Math.round(ty + sy);
          if (fx >= 0 && fx < SIZE && fy >= 0 && fy < SIZE) {
            next[fy * SIZE + fx] = cIdx;
          }
        }
      }
    }
    return next;
  }

  async function fetchSupply() {
    if (!collection) {
      collection = await window.SixteenBit.liveCollection(rpcCall);
      heroIdInput.max = String(collection.supply);
    }
    return collection.supply;
  }

  async function loadLiveHero(tokenId) {
    heroLoadBtn.disabled = true;
    heroRandomBtn.disabled = true;
    heroStatus.textContent = `Loading hero #${tokenId} from Polygon Amoy...`;
    heroStatus.dataset.error = "false";
    try {
      const idHex = BigInt(tokenId).toString(16).padStart(64, "0");
      if (!collection) await fetchSupply();
      const raw = await rpcCall(collection.nft, SEL_TOKEN_URI + idHex);
      const uri = decodeAbiString(raw);
      const jsonPrefix = "data:application/json;base64,";
      if (!uri.startsWith(jsonPrefix)) throw new Error("Unexpected tokenURI format");
      const meta = JSON.parse(base64ToUtf8(uri.slice(jsonPrefix.length)));
      const svgPrefix = "data:image/svg+xml;base64,";
      const svg = base64ToUtf8(meta.image.slice(svgPrefix.length));

      const attrs = {};
      for (const a of meta.attributes || []) attrs[a.trait_type] = a.value;
      const palIdx = Math.max(
        0,
        palettes.findIndex(p => p.name.toLowerCase() === (attrs.Palette || "").toLowerCase())
      );
      selectedPalette = palIdx;
      paletteSelect.value = String(palIdx);
      backdrop = mapBackdropName(attrs.Backdrop);
      backdropSelect.value = backdrop;
      trim = 0;
      trimInput.value = "0";
      trimVal.textContent = "0";
      presetSelect.value = "";

      pushUndo();
      pixels = parseHeroSvg(svg, palettes[palIdx]);
      renderSwatches();
      refresh();

      lastHeroInfo = { tokenId, name: meta.name, palette: palIdx, backdrop };
      heroStatus.textContent = `Loaded #${tokenId} "${meta.name}" live from ${collection.current ? "Polygon Amoy" : "the earlier Polygon Amoy collection"}.`;
      heroMeta.innerHTML = "";
      const summary = document.createElement("span");
      summary.textContent = `${meta.name} · ${attrs.Palette || "?"} · ${attrs.Backdrop || "?"} · ${attrs.Head || "?"}`;
      const link = document.createElement("a");
      link.href = `https://16bit.money/smart-contract?chain=80002&view=card3d&token=${tokenId}`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View 3D card on 16bit.money ↗";
      heroMeta.append(summary);
      if (collection.current) heroMeta.append(link); // 16bit.money only shows the current collection
      sendCurrentToBevyIfOpen();
    } catch (err) {
      heroStatus.textContent = `Could not load hero #${tokenId}: ${err.message}`;
      heroStatus.dataset.error = "true";
    } finally {
      heroLoadBtn.disabled = false;
      heroRandomBtn.disabled = false;
    }
  }

  heroLoadBtn.addEventListener("click", () => {
    const id = Math.max(1, parseInt(heroIdInput.value, 10) || 1);
    heroIdInput.value = String(id);
    loadLiveHero(id);
  });
  heroRandomBtn.addEventListener("click", async () => {
    try {
      const supply = await fetchSupply();
      if (!supply) throw new Error("No tokens minted yet");
      const pick = 1 + Math.floor(Math.random() * supply);
      heroIdInput.value = String(pick);
      await loadLiveHero(pick);
    } catch (err) {
      heroStatus.textContent = `Supply check failed: ${err.message}`;
      heroStatus.dataset.error = "true";
    }
  });

  // ---- Mode switching & optional Bevy WASM Studio ----
  function sendCurrentToBevyIfOpen() {
    if (!bevyFrame || !bevyFrame.contentWindow) return;
    bevyFrame.contentWindow.postMessage({
      type: "sixteenbit:load",
      hex: bytesToHex(lastRleBytes),
      paletteId: selectedPalette,
      backdropId: backdrop === "gradient" ? 1 : backdrop === "spotlight" ? 2 : backdrop === "dungeon" ? 3 : backdrop === "horizon" ? 4 : 0,
      trim,
    }, window.location.origin);
  }

  function mountBevyStudio() {
    if (bevyFrame) return;
    bevyStatus.textContent = "Loading full Bevy 0.12 + bevy_egui SIXTEENBIT Studio (WASM)...";
    const frame = document.createElement("iframe");
    frame.src = "/assets/wasm/studio/index.html";
    frame.title = "SIXTEENBIT Studio (full Bevy WebAssembly editor)";
    frame.className = "sb-bevy-frame";
    frame.loading = "eager";
    frame.allow = "clipboard-write";
    frame.addEventListener("load", () => {
      bevyStatus.textContent = "SIXTEENBIT Studio ready. Click inside the canvas to draw or use keyboard shortcuts.";
      setTimeout(sendCurrentToBevyIfOpen, 1500);
    });
    bevyMount.textContent = "";
    bevyMount.appendChild(frame);
    bevyFrame = frame;
    if (heroSendBevyBtn) heroSendBevyBtn.disabled = false;
  }

  if (heroSendBevyBtn) {
    heroSendBevyBtn.addEventListener("click", () => {
      switchMode("bevy");
      sendCurrentToBevyIfOpen();
    });
  }
  if (bevyLaunchBtn) bevyLaunchBtn.addEventListener("click", mountBevyStudio);

  function switchMode(mode) {
    const isBevy = mode === "bevy";
    litePanel.hidden = isBevy;
    bevyPanel.hidden = !isBevy;
    modeButtons.forEach(b => {
      const active = b.dataset.sbMode === mode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }

  modeButtons.forEach(b => b.addEventListener("click", () => switchMode(b.dataset.sbMode)));

  // ---- Boot ----
  async function init() {
    pixels = parsePreset(PRESETS.wizard);
    renderSwatches();
    refresh();

    // Load exact 16 palettes JSON
    try {
      const res = await fetch("/assets/data/sixteenbit-palettes.json");
      if (res.ok) {
        palettes = await res.json();
        paletteSelect.textContent = "";
        for (const p of palettes) {
          const opt = document.createElement("option");
          opt.value = String(p.id);
          opt.textContent = `P${p.id}: ${p.name}`;
          paletteSelect.appendChild(opt);
        }
        paletteSelect.value = String(selectedPalette);
        renderSwatches();
        renderCanvas();
      }
    } catch {}

    // Load tiny sixteenbit_encoding.wasm (zero Bevy deps)
    try {
      const res = await fetch("/assets/wasm/sixteenbit_encoding.wasm");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const bytes = await res.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes, {});
      wasm = instance.exports;
      wasmBadge.textContent = `Rust WASM active (${Math.round(bytes.byteLength / 1024)} KB)`;
      wasmBadge.dataset.ready = "true";
      encodeCurrent();
    } catch {
      wasmBadge.textContent = "JS fallback encoder active";
      wasmBadge.dataset.ready = "false";
    }

    // Quietly fetch live supply count for the Random Hero button
    fetchSupply().then(n => {
      if (n > 0) heroStatus.textContent = collection.current ? `${n} live heroes on Polygon Amoy. Load any #1-${n}.` : `The new Polygon Amoy collection has no heroes yet. Load any of ${n} from the earlier one.`;
    }).catch(() => {});
  }

  init();
})();
