/* The two "how it works" demos on the SixteenBit page: Mirror-RLE v3 byte by byte, and the 32-bit hero DNA.
 * Everything shown is worked out here by sixteenbit-codec.js from the newest contract's own art data.
 * The network is used only when a visitor asks to load a live hero. */
(async () => {
  "use strict";
  const encodingRoot = document.getElementById("sx-encoding");
  const dnaRoot = document.getElementById("sx-dna");
  const codec = window.SixteenBit;
  if (!encodingRoot || !dnaRoot || !codec) return;
  const { SIZE, PIXELS } = codec;
  const $ = id => document.getElementById(id);

  const load = async path => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response.json();
  };
  let art;
  let palettes;
  try {
    [art, palettes] = await Promise.all([load("/assets/data/sixteenbit-art.json"), load("/assets/data/sixteenbit-palettes.json")]);
  } catch (error) {
    for (const root of [encodingRoot, dnaRoot]) {
      const message = document.createElement("p");
      message.className = "sb-status";
      message.dataset.error = "true";
      message.textContent = `The art data did not load (${error.message}). Reload the page to try again.`;
      root.replaceChildren(message);
    }
    return;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(className, onClick) {
    const node = el("button", className);
    node.type = "button";
    node.addEventListener("click", onClick);
    return node;
  }
  const number = value => value.toLocaleString("en-US");
  const count = (value, word) => `${number(value)} ${word}${value === 1 ? "" : "s"}`;
  const binary = (value, bits) => value.toString(2).padStart(bits, "0");
  const hex = (value, digits) => value.toString(16).padStart(digits, "0");
  const press = (node, on) => { node.classList.toggle("is-active", on); node.setAttribute("aria-pressed", String(on)); };

  // rows: { label, bytes, ours }. Every row is one series, so the custom format is told apart by its label and accent.
  function drawBars(list, rows) {
    const largest = Math.max(...rows.map(row => row.bytes));
    list.replaceChildren(...rows.map(row => {
      const item = el("li", `sx-bar${row.ours ? " is-ours" : ""}`);
      const track = el("span", "sx-track");
      const fill = el("span", "sx-fill");
      fill.style.width = `${row.bytes / largest * 100}%`;
      track.append(fill);
      track.setAttribute("aria-hidden", "true");
      item.append(el("span", "sx-bar-label", row.label), track, el("span", "sx-bar-value", count(row.bytes, "byte")));
      return item;
    }));
  }

  // Every palette has a colour about as dark as the page, so dark art gets a light edge to stay visible.
  function outline(context, filled, cell, line) {
    const has = (x, y) => x >= 0 && x < SIZE && y >= 0 && y < SIZE && filled(y * SIZE + x);
    context.fillStyle = "#b9b2d6";
    for (let i = 0; i < PIXELS; i++) {
      if (filled(i)) continue;
      const x = i % SIZE;
      const y = i >> 4;
      if (has(x - 1, y)) context.fillRect(x * cell, y * cell, line, cell);
      if (has(x + 1, y)) context.fillRect((x + 1) * cell - line, y * cell, line, cell);
      if (has(x, y - 1)) context.fillRect(x * cell, y * cell, cell, line);
      if (has(x, y + 1)) context.fillRect(x * cell, (y + 1) * cell - line, cell, line);
    }
  }

  function paintSprite(canvas, pixels, palette) {
    const context = canvas.getContext("2d");
    const cell = canvas.width / SIZE;
    context.clearRect(0, 0, canvas.width, canvas.height);
    pixels.forEach((color, i) => {
      if (!color) return;
      context.fillStyle = palette.colors[color];
      context.fillRect((i % SIZE) * cell, (i >> 4) * cell, cell, cell);
    });
    outline(context, i => pixels[i] > 0, cell, 3);
  }

  // ---- Encoding ----

  const SLOTS = { head: "Heads", hat: "Hats", eyes: "Eyes", body: "Bodies", feet: "Feet", item: "Items" };
  const COLORS = ["empty", "dark", "bright", "skin", "accent 1", "accent 2", "accent 3", "accent 4"];
  const layers = Object.entries(art.slots).flatMap(([slot, list]) => list.map(layer => {
    const pixels = codec.decode(codec.hexToBytes(layer.hex), layer.trim);
    return { ...layer, slot, pixels, box: codec.measure(pixels, layer.trim), stages: codec.stages(pixels, layer.trim) };
  }));
  const STAGE_NAMES = { raw: "Raw 3-bit pixels", runs: "Store runs of colour", trim: "Skip the rows above", crop: "Crop the sides", mirror: "Store half if mirrored", tail: "Drop the empty end" };

  const canvas = $("sx-canvas");
  const context = canvas.getContext("2d");
  const picker = $("sx-source");
  const stageList = $("sx-stages");
  const byteList = $("sx-bytes");
  const detail = $("sx-detail");
  const playButton = $("sx-play");

  let picture = null; // { pixels, trim, palette, encoded, stages }
  let stageIndex = 5;
  let selected = null; // index into encoded.bytes
  let painted = null; // while decoding: how many bytes have been read
  let scope = "one";
  let timer = 0;

  encodingRoot.querySelectorAll('[data-sx="layers"]').forEach(node => { node.textContent = layers.length; });
  encodingRoot.querySelector('[data-sx="symmetric"]').textContent = layers.filter(layer => layer.box.sym).length;

  picker.replaceChildren(new Option("What I drew in the studio", "studio"));
  for (const slot of Object.keys(art.slots)) {
    const group = el("optgroup");
    group.label = SLOTS[slot] || slot;
    layers.forEach((layer, i) => { if (layer.slot === slot) group.append(new Option(layer.name, String(i))); });
    picker.append(group);
  }

  function stopPlaying() {
    clearInterval(timer);
    timer = 0;
    playButton.textContent = "Play decode";
    detail.setAttribute("aria-live", "polite");
  }

  function choosePicture(keepStage) {
    stopPlaying();
    let source;
    if (picker.value === "studio") {
      const drawn = $("sixteenbit-workbench")?.sixteenbitCanvas || { pixels: new Uint8Array(PIXELS), trim: 0, palette: 0 };
      source = { pixels: drawn.pixels, trim: drawn.trim, palette: palettes[drawn.palette] || palettes[0], name: "The studio drawing" };
    } else {
      const layer = layers[Number(picker.value)];
      source = { pixels: layer.pixels, trim: layer.trim, palette: palettes[0], name: layer.name };
    }
    picture = { ...source, encoded: codec.encode(source.pixels, source.trim), stages: codec.stages(source.pixels, source.trim) };
    if (!keepStage) stageIndex = 5;
    selected = null;
    painted = null;
    drawStages();
    drawBytes();
    drawComparison();
    update();
  }

  function stageNote(stage) {
    const { box } = picture.encoded;
    const last = box.left + box.width - 1;
    switch (stage.key) {
      case "raw": return "Seven colours and empty need 3 bits a pixel. 16 × 16 pixels take 96 bytes, however little is drawn.";
      case "runs": return "Read left to right, top to bottom, each stretch of one colour becomes one byte: 3 bits of colour and 5 bits of length.";
      case "trim": return picture.trim ? `The contract knows this kind of layer starts on row ${picture.trim}, so the empty rows above it are never stored.` : "This one may start on the top row, so there is nothing to skip. Bodies start on row 8, which skips half the canvas.";
      case "crop": return box.empty ? "Nothing is drawn, so one header byte is enough." : `A 1-byte header records that the art sits in columns ${box.left} to ${last}. Runs no longer have to cross the empty sides.`;
      case "mirror": return box.sym ? `The two halves match, so only ${box.stored} of ${box.width} columns are stored. The decoder draws the rest in reverse.` : "The two halves differ here, so every column is stored and this step saves nothing.";
      default: return "Empty runs at the end are left out. When the bytes stop, the rest stays empty. This is exactly what the contract stores.";
    }
  }

  function drawStages() {
    const totals = codec.stages(picture.pixels, picture.trim).map((stage, i) => scope === "one" ? stage.bytes : layers.reduce((sum, layer) => sum + layer.stages[i].bytes, 0));
    const largest = Math.max(...totals);
    stageList.replaceChildren(...picture.stages.map((stage, i) => {
      const item = el("li");
      const row = button("sx-stage", () => { stopPlaying(); stageIndex = i; selected = null; painted = null; update(); });
      const track = el("span", "sx-track");
      const fill = el("span", "sx-fill");
      fill.style.width = `${totals[i] / largest * 100}%`;
      track.append(fill);
      row.append(el("span", "sx-stage-name", STAGE_NAMES[stage.key]), track, el("span", "sx-bar-value", `${number(totals[i])} B`));
      item.append(row);
      return item;
    }));
  }

  function drawBytes() {
    byteList.replaceChildren(...picture.encoded.bytes.map((byte, i) => {
      const chip = button(`sx-byte${i ? "" : " is-header"}`, () => { stopPlaying(); painted = null; choose(i); });
      const color = byte >> 5;
      if (i && color) chip.style.setProperty("--chip", picture.palette.colors[color]);
      if (i && !color) chip.classList.add("is-empty");
      chip.append(el("span", "sx-chip"), el("span", "", hex(byte, 2)));
      chip.setAttribute("aria-label", i ? `Byte ${i + 1}, ${hex(byte, 2)}: ${count((byte & 31) + 1, "pixel")} of ${COLORS[color]}` : `Byte 1, ${hex(byte, 2)}: header`);
      return chip;
    }));
  }

  function choose(index) {
    selected = index;
    stageIndex = 5;
    update();
  }

  function bitGroup(value, bits, label) {
    const group = el("div", "sx-bitgroup");
    const row = el("span", "sx-bitrow");
    for (const bit of binary(value, bits)) row.append(el("span", bit === "1" ? "is-on" : "", bit));
    group.append(row, el("span", "sx-bitlabel", label));
    return group;
  }

  // All 256 header values: the first four bits down, the last four across. The staircase splits plain from mirrored.
  function headerMap(byte) {
    const map = el("canvas", "sx-map");
    map.width = map.height = 160;
    const pen = map.getContext("2d");
    const style = getComputedStyle(encodingRoot);
    for (let value = 0; value < 256; value++) {
      pen.globalAlpha = value === byte ? 1 : .45;
      pen.fillStyle = value === byte ? "#fff" : codec.decodeHeader(value).sym ? style.getPropertyValue("--cyan") : style.getPropertyValue("--violet");
      pen.fillRect((value & 15) * 10 + 1, (value >> 4) * 10 + 1, 8, 8);
    }
    map.setAttribute("role", "img");
    map.setAttribute("aria-label", "Map of the 256 header values: 136 plain and 120 mirrored");
    return map;
  }

  function drawDetail() {
    detail.replaceChildren();
    detail.classList.toggle("is-open", selected !== null);
    if (selected === null) {
      const { box, bytes } = picture.encoded;
      detail.append(el("p", "", box.empty ? "An empty picture is the single byte 00." : `${picture.name} is ${count(bytes.length, "byte")}: 1 header and ${count(bytes.length - 1, "run")}.`));
      return;
    }
    const byte = picture.encoded.bytes[selected];
    const bits = el("div", "sx-bitgroups");
    const text = el("div", "sx-detail-text");
    if (selected === 0) {
      const hi = byte >> 4;
      const lo = byte & 15;
      const { sym, left, width } = codec.decodeHeader(byte);
      bits.append(bitGroup(hi, 4, `first half = ${hi}`), bitGroup(lo, 4, `second half = ${lo}`));
      text.append(
        el("p", "", sym ? `${hi} + ${lo} = ${hi + lo}, which is over 15, so the art is mirrored. It starts at column 15 − ${hi} = ${left} and is 17 − ${lo} = ${width} wide.`
          : `${hi} + ${lo} = ${hi + lo}, which is 15 or less, so the art is stored in full. It starts at column ${hi} and is ${lo} + 1 = ${width} wide.`),
        el("p", "sx-note", "Read plainly, any pair over 15 would run off the right edge, so no artwork can ever use it. Those 120 spare values, the lower right of the map, carry the mirror flag, and the header stays one byte."));
      detail.append(bits, text, headerMap(byte));
      return;
    }
    const run = picture.encoded.runs[selected - 1];
    bits.append(bitGroup(run.color, 3, `colour ${run.color}, ${COLORS[run.color]}`), bitGroup(run.length - 1, 5, `${run.length - 1} + 1 = ${count(run.length, "pixel")}`));
    text.append(el("p", "", run.color ? `Draw ${count(run.length, "pixel")} of ${COLORS[run.color]}${run.mirrored.length ? `, plus ${run.mirrored.length} mirrored across the middle for free` : ""}.` : `Skip ${count(run.length, "pixel")}, leaving whatever is underneath.`));
    detail.append(bits, text);
  }

  function drawCanvas() {
    const stage = picture.stages[stageIndex];
    const { box } = picture.encoded;
    const cell = canvas.width / SIZE;
    const style = getComputedStyle(encodingRoot);
    const accent = style.getPropertyValue("--green").trim();
    const cool = style.getPropertyValue("--cyan").trim();
    const runs = stage.runs;
    const active = selected ? runs[selected - 1] : null;
    const visible = new Uint8Array(PIXELS).fill(painted === null ? 1 : 0);
    if (painted !== null) runs.slice(0, Math.max(0, painted - 1)).forEach(run => { for (const i of [...run.cells, ...run.mirrored]) visible[i] = 1; });
    const lit = active ? new Set([...active.cells, ...active.mirrored]) : null;
    const inStore = i => (i >> 4) >= stage.trim && i % SIZE >= stage.left && i % SIZE < stage.left + stage.stored;

    context.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < PIXELS; i++) {
      const x = (i % SIZE) * cell;
      const y = (i >> 4) * cell;
      const color = visible[i] ? picture.pixels[i] : 0;
      const stored = inStore(i);
      context.globalAlpha = 1;
      context.fillStyle = (i + (i >> 4)) % 2 ? "#3f385a" : "#383150";
      context.fillRect(x, y, cell, cell);
      if (color) {
        context.globalAlpha = lit && !lit.has(i) ? .28 : stored ? 1 : .5;
        context.fillStyle = picture.palette.colors[color];
        context.fillRect(x, y, cell, cell);
      }
      context.globalAlpha = 1;
      if (!stored) {
        context.strokeStyle = "rgba(255, 255, 255, .16)";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x, y + cell);
        context.lineTo(x + cell, y);
        context.stroke();
      }
    }
    outline(context, i => visible[i] && picture.pixels[i] > 0, cell, 3);
    if (stage.key === "raw") {
      context.strokeStyle = "rgba(255, 255, 255, .22)";
      context.lineWidth = 1;
      for (let i = 0; i < PIXELS; i++) context.strokeRect((i % SIZE) * cell + .5, (i >> 4) * cell + .5, cell, cell);
    }
    // A run is a chain of capsules, one for each row it touches.
    const capsules = (cells, inset) => {
      const rows = new Map();
      for (const i of cells) rows.set(i >> 4, [...(rows.get(i >> 4) || []), i % SIZE]);
      for (const [row, columns] of rows) {
        const first = Math.min(...columns);
        context.strokeRect(first * cell + inset, row * cell + inset, (Math.max(...columns) - first + 1) * cell - inset * 2, cell - inset * 2);
      }
    };
    runs.forEach((run, i) => {
      if (painted !== null && i >= painted - 1) return;
      context.strokeStyle = run.color ? "rgba(255, 255, 255, .62)" : "rgba(255, 255, 255, .24)";
      context.lineWidth = 2;
      if (!active) capsules(run.cells, 5);
    });
    if (active) {
      context.lineWidth = 6;
      context.strokeStyle = accent;
      capsules(active.cells, 4);
      context.strokeStyle = cool;
      context.setLineDash([10, 7]);
      if (active.mirrored.length) capsules(active.mirrored, 4);
      context.setLineDash([]);
    }
    if (selected === 0 || (stage.key === "crop" && !box.empty)) {
      context.lineWidth = 6;
      context.strokeStyle = accent;
      context.strokeRect(box.left * cell + 3, picture.trim * cell + 3, box.width * cell - 6, canvas.height - picture.trim * cell - 6);
    }
    if (box.sym && stageIndex >= 4) {
      const middle = (box.left + box.width / 2) * cell;
      context.lineWidth = 3;
      context.strokeStyle = cool;
      context.setLineDash([12, 9]);
      context.beginPath();
      context.moveTo(middle, picture.trim * cell);
      context.lineTo(middle, canvas.height);
      context.stroke();
      context.setLineDash([]);
    }
    canvas.setAttribute("aria-label", `${picture.name}, 16 by 16 pixels, ${STAGE_NAMES[stage.key].toLowerCase()}`);
  }

  function update() {
    [...stageList.children].forEach((item, i) => press(item.firstChild, i === stageIndex));
    [...byteList.children].forEach((chip, i) => { press(chip, i === selected); chip.classList.toggle("is-unread", painted !== null && i >= painted); });
    $("sx-stage-note").textContent = stageNote(picture.stages[stageIndex]);
    $("sx-prev").disabled = selected === null;
    $("sx-next").disabled = selected === picture.encoded.bytes.length - 1;
    drawDetail();
    drawCanvas();
    if (selected === null) return;
    const mini = el("canvas", "sx-mini"); // shown on narrow screens, where the picture is far above
    mini.width = mini.height = 320;
    mini.getContext("2d").drawImage(canvas, 0, 0, 320, 320);
    mini.setAttribute("aria-hidden", "true");
    detail.append(mini);
  }

  function step(by) {
    stopPlaying();
    const next = selected === null ? 0 : selected + by;
    if (next < 0) { selected = null; painted = null; update(); return; }
    painted = next + 1;
    choose(Math.min(next, picture.encoded.bytes.length - 1));
  }

  function play() {
    if (timer) { stopPlaying(); return; }
    const total = picture.encoded.bytes.length;
    const finished = selected === null || selected === total - 1;
    detail.setAttribute("aria-live", "off"); // do not read out every byte
    playButton.textContent = "Pause";
    painted = finished ? 1 : selected + 1;
    choose(painted - 1);
    timer = setInterval(() => {
      if (painted >= total) { stopPlaying(); selected = null; painted = null; update(); return; }
      painted++;
      choose(painted - 1);
    }, Math.max(140, Math.min(650, 9000 / total)));
  }

  async function deflated(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return (await new Response(stream).arrayBuffer()).byteLength;
  }
  const smallestDeflate = async list => Math.min(...await Promise.all(list.map(deflated)));
  const join = arrays => { const out = new Uint8Array(arrays.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of arrays) { out.set(part, at); at += part.length; } return out; };

  let comparison = 0;
  async function drawComparison() {
    const ticket = ++comparison;
    const all = scope === "all";
    const list = all ? layers.map(layer => layer.pixels) : [picture.pixels];
    const ours = all ? layers.reduce((sum, layer) => sum + layer.stages[5].bytes, 0) : picture.encoded.bytes.length;
    const rows = [
      { label: "Raw 3-bit pixels", bytes: list.length * PIXELS * 3 / 8 },
      { label: "Ordinary run-length (count, colour)", bytes: list.reduce((sum, pixels) => sum + codec.pairRleSize(pixels), 0) },
    ];
    let solid = 0;
    try {
      const sizes = await Promise.all(list.map(pixels => smallestDeflate([pixels, codec.packThreeBit(pixels)])));
      rows.push({ label: all ? "Deflate, each layer on its own" : "Deflate (used by PNG and zip)", bytes: sizes.reduce((a, b) => a + b, 0) });
      if (all) {
        solid = await smallestDeflate([join(list), join(list.map(codec.packThreeBit))]);
        rows.push({ label: "Deflate, all layers in one block", bytes: solid });
      }
    } catch { /* A browser without CompressionStream shows the other rows. */ }
    if (ticket !== comparison) return;
    rows.push({ label: "Mirror-RLE v3", bytes: ours, ours: true });
    drawBars($("sx-compare"), rows);
    $("sx-compare-scope").textContent = all ? `all ${layers.length} layers` : picture.name;
    const offsets = Math.ceil((layers.length + 1) / 25) * 32;
    $("sx-compare-note").textContent = all
      ? `${solid ? "One Deflate block comes close, but drawing a single layer means unpacking everything before it, and the contract would need a full Deflate decoder. " : ""}Mirror-RLE needs one small loop and reads any layer directly. Finding each layer takes another ${offsets} bytes of offsets and ${art.slots.item.length} bytes of item start rows, not counted here.`
      : "Deflate is measured in your browser, without PNG or zip headers, which would add more. Its strength is long, repetitive data, and a tiny sprite gives it little to work with.";
  }

  encodingRoot.querySelectorAll("[data-sx-scope]").forEach(node => node.addEventListener("click", () => {
    scope = node.dataset.sxScope;
    encodingRoot.querySelectorAll("[data-sx-scope]").forEach(other => press(other, other === node));
    drawStages();
    drawComparison();
    update();
  }));
  picker.addEventListener("change", () => choosePicture(false));
  playButton.addEventListener("click", play);
  $("sx-prev").addEventListener("click", () => step(-1));
  $("sx-next").addEventListener("click", () => step(1));
  document.addEventListener("sixteenbit:canvas", () => { if (picker.value === "studio") choosePicture(true); });
  $("sb-explain")?.addEventListener("click", () => { picker.value = "studio"; choosePicture(false); });

  picker.value = String(Math.max(0, layers.findIndex(layer => layer.name === "Crown")));
  choosePicture(false);

  // ---- DNA ----

  const RPC_URL = "https://polygon-amoy-bor-rpc.publicnode.com";
  const NFT = "0xA0c6B9e109296D6B67A1C75b000C7A7ce5eDe95a";
  const SELECTORS = { supply: "0x009a9b7b", tokenDna: "0x23705f1f", artDescriptor: "0x69097e18", renderSvg: "0xe97a156e" };
  const status = $("sx-dna-status");
  const bitRow = $("sx-bits");
  const geneList = $("sx-genes");
  const fields = codec.FIELDS.map(field => ({ ...field, options: codec.choices(art, palettes, field.key) }));
  const bitButtons = [];
  const geneCards = new Map();
  let dna = 4182844558; // an example in golden sabatons

  for (const field of [...fields].reverse()) {
    const group = el("div", "sx-bitfield");
    const row = el("div", "sx-bitrow");
    for (let bit = field.shift + field.bits - 1; bit >= field.shift; bit--) {
      const node = button("", () => setDna((dna ^ (1 << bit)) >>> 0));
      bitButtons[bit] = node;
      row.append(node);
    }
    group.append(row, el("span", "sx-bitlabel", field.label));
    group.addEventListener("pointerenter", () => geneCards.get(field.key).card.classList.add("is-hot"));
    group.addEventListener("pointerleave", () => geneCards.get(field.key).card.classList.remove("is-hot"));
    bitRow.append(group);
  }
  for (const field of fields) {
    const card = el("div", "sx-gene");
    const note = el("p", "sx-note");
    const last = field.shift + field.bits - 1;
    const where = field.bits === 1 ? `bit ${field.shift}` : `bits ${field.shift}–${last}`;
    const label = el("label", "sb-control-label", field.label);
    const select = el("select", "sort-select");
    select.id = `sx-gene-${field.key}`;
    label.htmlFor = select.id;
    field.options.forEach((name, i) => select.append(new Option(name, String(i))));
    select.addEventListener("change", () => setDna(codec.pack({ ...codec.unpack(dna), [field.key]: Number(select.value) })));
    card.append(label, select, note);
    geneCards.set(field.key, { card, note, select, where });
    geneList.append(card);
  }

  const wait = message => { status.textContent = message; status.dataset.error = "false"; };
  const fail = message => { status.textContent = message; status.dataset.error = "true"; };

  function setDna(next, message) {
    dna = next >>> 0;
    const genes = codec.unpack(dna);
    const svg = codec.renderSvg(art, palettes, dna);
    const parts = codec.heroLayers(art, dna);
    const palette = palettes[genes.palette];
    $("sx-number").textContent = `0x${hex(dna, 8)} = ${number(dna)}`;
    bitButtons.forEach((node, bit) => {
      const on = Boolean((dna >>> bit) & 1);
      node.textContent = on ? "1" : "0";
      node.classList.toggle("is-on", on);
      node.setAttribute("aria-pressed", String(on));
      const field = fields.find(item => bit >= item.shift && bit < item.shift + item.bits);
      node.setAttribute("aria-label", `Bit ${bit}, ${field.label}`);
    });
    const chosen = {};
    for (const field of fields) {
      const { note, select, where } = geneCards.get(field.key);
      const raw = genes[field.key];
      const value = codec.resolve(field, raw, field.options.length);
      chosen[field.key] = field.options[value];
      select.value = String(value);
      note.textContent = `${where} = ${raw}${raw === value ? "" : `, past the end of the list, so it wraps to ${value}`}`;
    }
    const gaze = codec.gaze(art, dna);
    geneCards.get("eyeDir").note.textContent += gaze === "Forward" ? ". These eyes are symmetrical, so they look forward" : `, so the hero looks ${gaze.toLowerCase()}`;
    const hero = $("sx-hero");
    hero.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    hero.alt = `Hero: ${chosen.head} head, hat ${chosen.hat}, ${chosen.eyes} eyes, ${chosen.body}, ${chosen.feet}, item ${chosen.item}, ${chosen.palette} palette on ${chosen.backdrop}`;

    const stepCard = (pixels, label, name, about) => {
      const item = el("li");
      const thumb = el("canvas");
      thumb.width = thumb.height = SIZE * 20;
      thumb.setAttribute("aria-hidden", "true");
      paintSprite(thumb, pixels, palette);
      item.append(thumb, el("span", "sb-control-label", label), el("strong", "", name), el("span", "sx-note", about));
      return item;
    };
    const sprite = codec.composite(parts);
    const { from, to, pixels: centered } = codec.center(sprite, genes.mirror === 1);
    const moved = to[0] - from[0];
    const shift = moved ? `${count(Math.abs(moved), "pixel")} ${moved < 0 ? "left" : "right"}` : "Already centred";
    $("sx-layers").replaceChildren(
      ...parts.map(part => stepCard(codec.composite([part]), part.label, part.name, part.bytes.length ? count(part.bytes.length, "byte") : "nothing to draw")),
      stepCard(centered, "Shift", genes.mirror ? `Mirrored, ${shift.toLowerCase()}` : shift, `columns ${from.join("–")}${moved ? ` to ${to.join("–")}` : ""}`));
    drawBars($("sx-dna-sizes"), [
      { label: "The finished SVG", bytes: svg.length },
      { label: "One Mirror-RLE sprite for the whole hero", bytes: codec.encode(sprite, 0).bytes.length },
      { label: "DNA", bytes: 4, ours: true },
    ]);
    $("sx-dna-note").textContent = `The ${layers.length} layers (${number(art.bytes.art)} bytes), ${palettes.length} palettes (${art.bytes.palettes} bytes) and trait names (${art.bytes.names} bytes) are stored once and shared. After that, each hero’s look costs 4 bytes, and those bits can spell ${number(codec.combinations(art, palettes))} trait combinations.`;
    wait(message || "Every picture here is drawn in your browser from the contract’s own data.");
  }

  async function call(to, data) {
    const response = await fetch(RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (result.error) throw new Error(result.error.message || "the network refused the call");
    return result.result;
  }
  const word = value => BigInt(value).toString(16).padStart(64, "0");
  function abiString(data) {
    const bytes = Uint8Array.from(codec.hexToBytes(data.slice(2)));
    const length = Number(BigInt(`0x${data.slice(66, 130)}`));
    return new TextDecoder().decode(bytes.subarray(64, 64 + length));
  }
  async function online(node, message, work) {
    node.disabled = true;
    wait(message);
    try { await work(); } catch (error) { fail(`Could not reach the contract on Polygon Amoy (${error.message}). Try again in a moment.`); }
    node.disabled = false;
  }

  $("sx-random").addEventListener("click", () => {
    const genes = {};
    for (const field of fields) genes[field.key] = Math.floor(Math.random() * field.options.length);
    setDna(codec.pack(genes));
  });
  $("sx-token-form").addEventListener("submit", event => {
    event.preventDefault();
    const id = Math.max(1, Math.floor(Number($("sx-token").value) || 1));
    online(event.submitter || event.currentTarget.querySelector("button"), `Reading hero #${id} from Polygon Amoy…`, async () => {
      const [supply, value] = await Promise.all([call(NFT, SELECTORS.supply), call(NFT, SELECTORS.tokenDna + word(id))]);
      if (BigInt(id) > BigInt(supply)) { fail(`Only ${number(Number(BigInt(supply)))} heroes exist so far. Pick a lower number.`); return; }
const live = Number(BigInt(value));
      setDna(live, `Hero #${id}, read live from Polygon Amoy.`);
      // Say whether the contract that is live right now draws this hero the same way.
      const renderer = `0x${(await call(NFT, SELECTORS.artDescriptor)).slice(-40)}`;
      const theirs = abiString(await call(renderer, SELECTORS.renderSvg + word(live)));
      if (dna !== live) return;
      wait(theirs === codec.renderSvg(art, palettes, live)
        ? `Hero #${id}, read live from Polygon Amoy. The live contract draws the same ${number(theirs.length)} characters of SVG.`
        : `Hero #${id}’s real DNA from Polygon Amoy, drawn with the newest art. The live contract still uses an earlier art set, so it looks different there.`);
    });
  });

  setDna(dna, "An example hero, drawn in your browser from the contract’s own data.");
})();
