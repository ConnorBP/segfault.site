/* SixteenBit's Mirror-RLE v3 codec and 32-bit hero DNA, as pure functions with no page access.
 * A port of sixteenbit/src/encodings/onebyte_rle.rs and SixteenbitArt.renderSvg (v3); tests/sixteenbit_test.mjs
 * compares its output with SVGs drawn by the compiled contract. */
(function () {
  "use strict";
  const SIZE = 16;
  const PIXELS = SIZE * SIZE;

  // ---- Mirror-RLE v3 ----

  function decodeHeader(byte) {
    const hi = byte >> 4;
    const lo = byte & 15;
    return hi + lo <= 15 ? { sym: false, left: hi, width: lo + 1 } : { sym: true, left: 15 - hi, width: 17 - lo };
  }

  function encodeHeader(sym, left, width) {
    return sym ? ((15 - left) << 4) | (17 - width) : (left << 4) | (width - 1);
  }

  // The box of columns in use from row `trim` down, and whether its two halves match.
  function measure(pixels, trim) {
    let min = SIZE;
    let max = -1;
    for (let i = trim * SIZE; i < PIXELS; i++) {
      if (!pixels[i]) continue;
      min = Math.min(min, i % SIZE);
      max = Math.max(max, i % SIZE);
    }
    if (max < 0) return { empty: true, sym: false, left: 0, width: 1, stored: 1 };
    const width = max - min + 1;
    let sym = width >= 2;
    for (let y = trim; sym && y < SIZE; y++) {
      for (let dx = 0; dx < width >> 1; dx++) {
        if (pixels[y * SIZE + min + dx] !== pixels[y * SIZE + max - dx]) { sym = false; break; }
      }
    }
    return { empty: false, sym, left: min, width, stored: sym ? Math.ceil(width / 2) : width };
  }

  // Runs of one colour, read left to right and top to bottom over `stored` columns. cells: the pixels a run fills.
  function findRuns(pixels, trim, left, stored) {
    const runs = [];
    for (let y = trim; y < SIZE; y++) {
      for (let dx = 0; dx < stored; dx++) {
        const cell = y * SIZE + left + dx;
        const last = runs[runs.length - 1];
        if (last && last.color === pixels[cell] && last.length < 32) {
          last.length++;
          last.cells.push(cell);
        } else {
          runs.push({ color: pixels[cell], length: 1, cells: [cell], mirrored: [] });
        }
      }
    }
    return runs;
  }

  function dropTail(runs) {
    const kept = runs.slice();
    while (kept.length && kept[kept.length - 1].color === 0) kept.pop();
    return kept;
  }

  function encode(pixels, trim) {
    const box = measure(pixels, trim);
    const runs = box.empty ? [] : dropTail(findRuns(pixels, trim, box.left, box.stored));
    if (box.sym) {
      for (const run of runs) {
        run.mirrored = run.cells
          .map(cell => cell - (cell % SIZE) + 2 * box.left + box.width - 1 - (cell % SIZE))
          .filter((cell, i) => cell !== run.cells[i]);
      }
    }
    const header = encodeHeader(box.sym, box.left, box.width);
    return { box, header, runs, bytes: [header, ...runs.map(run => (run.color << 5) | (run.length - 1))] };
  }

  // Draws a layer onto `canvas`, leaving what is under its empty pixels. flip: the contract's eye-direction flip.
  function decodeOnto(canvas, bytes, trim, flip) {
    if (!bytes.length) return canvas;
    const { sym, left, width } = decodeHeader(bytes[0]);
    const stored = sym ? Math.ceil(width / 2) : width;
    const plot = (x, y, color) => {
      const column = flip ? 14 - x : x;
      if (column >= 0 && column < SIZE) canvas[y * SIZE + column] = color;
    };
    let dx = 0;
    let y = trim;
    for (let i = 1; i < bytes.length; i++) {
      const color = bytes[i] >> 5;
      for (let n = (bytes[i] & 31) + 1; n > 0; n--) {
        if (y >= SIZE) return canvas;
        if (color) {
          plot(left + dx, y, color);
          if (sym) plot(left + width - 1 - dx, y, color);
        }
        if (++dx === stored) { dx = 0; y++; }
      }
    }
    return canvas;
  }

  function decode(bytes, trim) {
    return decodeOnto(new Uint8Array(PIXELS), bytes, trim, false);
  }

  // The picture after each idea in the format is added to the one before. The last stage is the real encoding.
  function stages(pixels, trim) {
    const box = measure(pixels, trim);
    const real = encode(pixels, trim);
    const stage = (key, top, left, stored, header) => {
      const runs = header && box.empty ? [] : findRuns(pixels, top, left, stored);
      return { key, trim: top, left, stored, runs, bytes: header + runs.length };
    };
    return [
      { key: "raw", trim: 0, left: 0, stored: SIZE, runs: [], bytes: PIXELS * 3 / 8 },
      stage("runs", 0, 0, SIZE, 0),
      stage("trim", trim, 0, SIZE, 0),
      stage("crop", trim, box.left, box.width, 1),
      stage("mirror", trim, box.left, box.stored, 1),
      { key: "tail", trim, left: box.left, stored: box.stored, runs: real.runs, bytes: real.bytes.length },
    ];
  }

  // The same pixels in general-purpose formats: 3 bits a pixel, and run-length pairs (a count byte, then a colour byte).
  function packThreeBit(pixels) {
    const out = new Uint8Array(PIXELS * 3 / 8);
    pixels.forEach((color, i) => {
      for (let bit = 0; bit < 3; bit++) {
        const at = i * 3 + bit;
        if (color & (4 >> bit)) out[at >> 3] |= 128 >> (at & 7);
      }
    });
    return out;
  }

  function pairRleSize(pixels) {
    let pairs = 0;
    for (let i = 0; i < PIXELS;) {
      let n = 1;
      while (i + n < PIXELS && pixels[i + n] === pixels[i] && n < 255) n++;
      pairs++;
      i += n;
    }
    return pairs * 2;
  }

  // ---- 32-bit DNA ----

  const FIELDS = [
    { key: "palette", label: "Palette", shift: 0, bits: 4 },
    { key: "backdrop", label: "Backdrop", shift: 4, bits: 2 },
    { key: "head", label: "Head", shift: 6, bits: 4 },
    { key: "hat", label: "Hat", shift: 10, bits: 4, optional: true },
    { key: "eyes", label: "Eyes", shift: 14, bits: 4 },
    { key: "body", label: "Body", shift: 18, bits: 4 },
    { key: "item", label: "Item", shift: 22, bits: 4, optional: true },
    { key: "mask", label: "Mask", shift: 26, bits: 2 },
    { key: "eyeDir", label: "Eye direction", shift: 28, bits: 1 },
    { key: "mirror", label: "Mirrored", shift: 29, bits: 1 },
    { key: "feet", label: "Feet", shift: 30, bits: 2 },
  ];
  const PAINT_ORDER = ["body", "feet", "head", "eyes", "hat", "item"];

  function unpack(dna) {
    const genes = {};
    for (const field of FIELDS) genes[field.key] = (dna >>> field.shift) & ((1 << field.bits) - 1);
    return genes;
  }

  function pack(genes) {
    return FIELDS.reduce((dna, field) => (dna | ((genes[field.key] & ((1 << field.bits) - 1)) << field.shift)) >>> 0, 0);
  }

  // The value the contract acts on: it wraps numbers past the end of a list, and 0 means None for hats and items.
  function resolve(field, value, count) {
    if (field.optional) return value === 0 ? 0 : ((value - 1) % (count - 1)) + 1;
    return value % count;
  }

  function choices(art, palettes, key) {
    switch (key) {
      case "palette": return palettes.map(palette => palette.name);
      case "backdrop": return art.backdrops;
      case "mask": return art.masks;
      case "eyeDir": return ["As drawn", "Flipped"];
      case "mirror": return ["No", "Yes"];
      case "hat": case "item": return ["None", ...art.slots[key].map(layer => layer.name)];
      default: return art.slots[key].map(layer => layer.name);
    }
  }

  function combinations(art, palettes) {
    return FIELDS.reduce((total, field) => total * choices(art, palettes, field.key).length, 1);
  }

  const hexToBytes = hex => (hex.match(/../g) || []).map(pair => parseInt(pair, 16));

  function heroLayers(art, dna) {
    const genes = unpack(dna);
    return PAINT_ORDER.map(key => {
      const field = FIELDS.find(item => item.key === key);
      const list = art.slots[key];
      const id = resolve(field, genes[key], field.optional ? list.length + 1 : list.length);
      if (field.optional && id === 0) return { key, label: field.label, name: "None", bytes: [], trim: 0 };
      const layer = list[field.optional ? id - 1 : id];
      return { key, label: field.label, name: layer.name, bytes: hexToBytes(layer.hex), trim: layer.trim, flip: key === "eyes" && genes.eyeDir === 1 };
    });
  }

  function composite(layers) {
    const canvas = new Uint8Array(PIXELS);
    for (const layer of layers) decodeOnto(canvas, layer.bytes, layer.trim, layer.flip);
    return canvas;
  }

  // Which way the hero looks, as the contract's "Eye Direction" attribute says it.
  function gaze(art, dna) {
    const genes = unpack(dna);
    const eyes = heroLayers(art, dna).find(layer => layer.key === "eyes");
    const drawn = flip => composite([{ ...eyes, flip }]).join();
    if (drawn(false) === drawn(true)) return "Forward";
    return genes.eyeDir === genes.mirror ? "Right" : "Left";
  }

  // The contract's last step: find the columns in use and move the hero to the middle of 15, so a held item
  // never leaves it against an edge. from and to: the first and last column before and after. Mirroring turns it around in place.
  function center(canvas, mirror) {
    let min = SIZE;
    let max = -1;
    canvas.forEach((color, i) => {
      if (!color) return;
      min = Math.min(min, i % SIZE);
      max = Math.max(max, i % SIZE);
    });
    if (max < 0) return { from: null, to: null, transform: "", pixels: canvas };
    const target = (15 - (max - min)) >> 1;
    const pixels = new Uint8Array(PIXELS);
    canvas.forEach((color, i) => {
      const x = i % SIZE;
      if (color) pixels[i - x + (mirror ? target + max - x : target + x - min)] = color;
    });
    const transform = mirror ? `translate(${target + max + 1} 0) scale(-1 1)` : target === min ? "" : `translate(${target - min} 0)`;
    return { from: [min, max], to: [target, target + max - min], transform, pixels };
  }

  function backdropSvg(id, bg1, bg2, uid) {
    const cover = fill => `<rect width="16" height="16" fill="url(#${fill})"/>`;
    if (id === 0) return `<defs><linearGradient id="bg_${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>${cover(`bg_${uid}`)}`;
    if (id === 1) return `<defs><radialGradient id="bg_${uid}" cx="50%" cy="44%" r="66%"><stop offset="0%" stop-color="${bg2}"/><stop offset="100%" stop-color="${bg1}"/></radialGradient></defs>${cover(`bg_${uid}`)}`;
    if (id === 2) return `<defs><pattern id="bk_${uid}" width="6" height="8" patternUnits="userSpaceOnUse"><rect width="6" height="8" fill="${bg1}"/><rect y="0" width="6" height="1" fill="${bg2}"/><rect x="0" y="0" width="1" height="4" fill="${bg2}"/><rect y="4" width="6" height="1" fill="${bg2}"/><rect x="3" y="4" width="1" height="4" fill="${bg2}"/></pattern></defs>${cover(`bk_${uid}`)}`;
    return `<rect width="16" height="12" fill="${bg1}"/><rect x="2" y="2" width="1" height="1" fill="#ffffff" fill-opacity="0.7"/><rect x="6" y="1" width="1" height="1" fill="#ffffff" fill-opacity="0.5"/><rect x="12" y="2" width="2" height="2" fill="#ffe08a" fill-opacity="0.85"/><rect x="13" y="2" width="1" height="1" fill="${bg1}"/><rect y="11" width="16" height="1" fill="${bg2}" fill-opacity="0.55"/><rect y="12" width="16" height="4" fill="${bg2}"/>`;
  }

  function maskSvg(id, uid) {
    if (id === 0) return "";
    const white = (attributes, opacity) => `<rect ${attributes} fill="#ffffff" fill-opacity="${opacity}"/>`;
    const body = id === 1 ? white('width="2" height="1"', "0.10")
      : id === 2 ? white('width="1" height="2"', "0.10")
      : white('width="1" height="1"', "0.14") + white('x="2" y="2" width="1" height="1"', "0.09") + white('x="1" y="2" width="1" height="1"', "0.04") + white('x="3" y="0" width="1" height="1"', "0.04");
    const size = id === 3 ? 4 : 2;
    return `<defs><pattern id="m_${uid}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${body}</pattern></defs><rect width="16" height="16" fill="url(#m_${uid})"/>`;
  }

  // Character for character what SixteenbitArt.renderSvg(dna) returns.
  function renderSvg(art, palettes, dna) {
    const genes = unpack(dna);
    const palette = palettes[genes.palette];
    const lower = color => color.toLowerCase();
    const canvas = composite(heroLayers(art, dna));
    let rects = "";
    for (let i = 0; i < PIXELS;) {
      const color = canvas[i];
      let n = 1;
      while ((i + n) % SIZE && canvas[i + n] === color) n++;
      if (color) rects += `<rect x="${i % SIZE}" y="${i >> 4}" width="${n}" height="1" fill="${lower(palette.colors[color])}"/>`;
      i += n;
    }
    const { transform } = center(canvas, genes.mirror === 1);
    if (transform) rects = `<g transform="${transform}">${rects}</g>`;
    const uid = String(dna >>> 0);
    return `<svg width="320" height="320" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">${backdropSvg(genes.backdrop, lower(palette.bg1), lower(palette.bg2), uid)}${maskSvg(genes.mask, uid)}${rects}</svg>`;
  }

  // The collections on Polygon Amoy, newest first. A new one starts empty, so heroes come from the newest that has any.
  const COLLECTIONS = ["0xF7394Fb9cEE0F1892E5C923BC8D3ae7b58EfE5F7", "0xA0c6B9e109296D6B67A1C75b000C7A7ce5eDe95a"];
  async function liveCollection(call) {
    for (const nft of COLLECTIONS) {
      const supply = Number(BigInt(await call(nft, "0x009a9b7b")));
      if (supply > 0) return { nft, supply, current: nft === COLLECTIONS[0] };
    }
    throw new Error("no heroes yet");
  }

  const api = { COLLECTIONS, liveCollection, SIZE, PIXELS, FIELDS, PAINT_ORDER, decodeHeader, encodeHeader, measure, encode, decode, stages, packThreeBit, pairRleSize, unpack, pack, resolve, choices, combinations, heroLayers, composite, center, gaze, renderSvg, hexToBytes };
  if (typeof window !== "undefined") window.SixteenBit = api;
  if (typeof module === "object" && module && module.exports) module.exports = api;
})();
