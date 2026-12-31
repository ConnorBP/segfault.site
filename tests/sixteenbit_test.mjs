#!/usr/bin/env node
// Checks assets/js/sixteenbit-codec.js offline. tests/fixtures/sixteenbit_svgs.json holds what the
// compiled v3 SixteenbitArt contract returned: renderSvg(dna), and "Eye Direction" from its token attributes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const codec = createRequire(import.meta.url)("../assets/js/sixteenbit-codec.js");
const read = path => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [art, palettes, fixtures] = (await Promise.all(["assets/data/sixteenbit-art.json", "assets/data/sixteenbit-palettes.json", "tests/fixtures/sixteenbit_svgs.json"].map(read))).map(text => JSON.parse(text));
const notes = await read("_data/project_notes.yml");

for (const { dna, svg, gaze } of fixtures) {
  assert.equal(codec.renderSvg(art, palettes, dna), svg, `DNA ${dna} must draw exactly what the contract draws`);
  assert.equal(codec.gaze(art, dna), gaze, `DNA ${dna} must look the way the contract says`);
}

// Every way the contract can shift a hero: one DNA for each used-column range, plain and mirrored, with the hash of its SVG.
const shifts = JSON.parse(await read("tests/fixtures/sixteenbit_shifts.json"));
for (const { dna, columns, mirrored, transform, sha256 } of shifts) {
  const { from, to, transform: ours, pixels } = codec.center(codec.composite(codec.heroLayers(art, dna)), mirrored);
  assert.deepEqual([from, ours || "none"], [columns, transform], `DNA ${dna} must shift as the contract does`);
  assert.equal(createHash("sha256").update(codec.renderSvg(art, palettes, dna)).digest("hex"), sha256, `DNA ${dna} must draw exactly what the contract draws`);
  const used = [...pixels.keys()].filter(i => pixels[i]).map(i => i % 16);
  assert.deepEqual([Math.min(...used), Math.max(...used)], to);
}
// No trait combination reaches a range that is missing above.
const known = new Set(shifts.map(shift => `${shift.columns} ${shift.mirrored}`));
const extent = list => list.map(layer => codec.center(codec.decode(codec.hexToBytes(layer.hex), layer.trim), false).from);
let ranges = new Set(["15,0"]);
for (const [slot, list] of Object.entries(art.slots)) {
  const next = new Set(slot === "hat" || slot === "item" ? ranges : []);
  for (const range of ranges) for (const [low, high] of extent(list)) { const [a, b] = range.split(",").map(Number); next.add(`${Math.min(a, low)},${Math.max(b, high)}`); }
  ranges = next;
}
for (const range of ranges) for (const mirrored of [false, true]) assert.ok(known.has(`${range} ${mirrored}`), `no contract sample for columns ${range}`);

const layers = Object.values(art.slots).flat();
let total = 0;
for (const layer of layers) {
  const pixels = codec.decode(codec.hexToBytes(layer.hex), layer.trim);
  const encoded = codec.encode(pixels, layer.trim);
  assert.equal(Buffer.from(encoded.bytes).toString("hex"), layer.hex, `${layer.name} must re-encode to its on-chain bytes`);
  const stages = codec.stages(pixels, layer.trim);
  assert.equal(stages.at(-1).bytes, encoded.bytes.length);
  assert.ok(stages.every(stage => stage.key === "raw" || stage.bytes >= encoded.bytes.length), `${layer.name}: no stage may beat the finished encoding`);
  // The cells each byte claims to draw are the picture.
  const drawn = new Uint8Array(codec.PIXELS);
  for (const run of encoded.runs) for (const cell of [...run.cells, ...run.mirrored]) drawn[cell] = run.color;
  assert.deepEqual(drawn, pixels, `${layer.name}: highlighted cells must match the artwork`);
  total += encoded.bytes.length;
}
assert.equal(total, art.bytes.art);

const blank = new Uint8Array(codec.PIXELS);
assert.deepEqual(codec.encode(blank, 0).bytes, [0]);
assert.deepEqual(codec.stages(blank, 0).map(stage => stage.bytes), [96, 8, 8, 1, 1, 1]);

const headers = new Set();
for (let byte = 0; byte < 256; byte++) {
  const { sym, left, width } = codec.decodeHeader(byte);
  assert.ok(left + width <= 16, `header ${byte} must stay on the canvas`);
  assert.equal(codec.encodeHeader(sym, left, width), byte);
  headers.add(`${sym} ${left} ${width}`);
}
assert.equal(headers.size, 256, "every header byte has its own meaning");

for (const dna of [0, 1, 961619086, 2654435769, 4294967295]) assert.equal(codec.pack(codec.unpack(dna)), dna);

// Heroes come from the newest collection that has any.
const [newest, earlier] = codec.COLLECTIONS;
const supplies = held => async nft => `0x${(held[nft] || 0).toString(16)}`;
assert.deepEqual(await codec.liveCollection(supplies({ [newest]: 3, [earlier]: 242 })), { nft: newest, supply: 3, current: true });
assert.deepEqual(await codec.liveCollection(supplies({ [earlier]: 242 })), { nft: earlier, supply: 242, current: false });
await assert.rejects(codec.liveCollection(supplies({})));

// The page's copy quotes these.
const heroes = codec.combinations(art, palettes);
for (const quote of [`${layers.length} modular 16x16`, `into ${total} bytes`, `${Object.values(art.slots).flat().length + palettes.length + art.backdrops.length + art.masks.length} trait names into ${art.bytes.names} bytes`, `${(Math.floor(heroes / 1e5) / 10).toFixed(1)}M`]) assert.ok(notes.includes(quote), `project_notes.yml should say "${quote}"`);
console.log(`SixteenBit codec: ${fixtures.length} contract SVGs and ${shifts.length} shift cases identical, ${layers.length} layers in ${total} bytes, ${heroes} heroes.`);
